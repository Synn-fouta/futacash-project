-- D'abord, ajouter created_by aux tables si nécessaire
-- Pour users
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'users' 
    AND column_name = 'created_by'
  ) THEN
    ALTER TABLE users ADD COLUMN created_by TEXT;
    COMMENT ON COLUMN users.created_by IS 'Source: signup_system, admin_merchant_creation';
  END IF;
END $$;

-- Pour profiles
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'profiles' 
    AND column_name = 'created_by'
  ) THEN
    ALTER TABLE profiles ADD COLUMN created_by TEXT;
    COMMENT ON COLUMN profiles.created_by IS 'Source de création: create_user_profile_function, admin_merchant_approval, super_admin_nomination';
  END IF;
END $$;

-- Pour wallets
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'wallets' 
    AND column_name = 'created_by'
  ) THEN
    ALTER TABLE wallets ADD COLUMN created_by TEXT DEFAULT 'system';
    COMMENT ON COLUMN wallets.created_by IS 'Source: create_user_wallet_function';
  END IF;
END $$;

-- Maintenant, supprimer les politiques existantes (après avoir créé les colonnes)
DROP POLICY IF EXISTS "Only system can insert profiles" ON profiles;
DROP POLICY IF EXISTS "Only system can manage wallets" ON wallets;
DROP POLICY IF EXISTS "Users can insert own data on signup" ON users;
DROP POLICY IF EXISTS "System can insert client profiles via function only" ON profiles;
DROP POLICY IF EXISTS "Admins can insert merchant profiles" ON profiles;
DROP POLICY IF EXISTS "Super admins can insert admin profiles" ON profiles;
DROP POLICY IF EXISTS "System can insert wallets via function only" ON wallets;

-- Seulement via fonction sécurisée (inscription)
CREATE POLICY "Users can insert via signup function only" ON users
  FOR INSERT WITH CHECK (
    -- SEULEMENT si l'ID correspond à l'utilisateur authentifié
    -- (vérification que c'est bien son propre compte)
    auth.uid() = id
    -- ET si c'est fait via le flux d'inscription normal
    AND created_by = 'signup_system'
  );

-- Les admins peuvent aussi créer des utilisateurs (pour les marchands)
CREATE POLICY "Admins can insert users for merchants" ON users
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.type = 'admin'
      AND profiles.is_active = true
    )
    -- Seulement pour création de comptes marchands
    AND created_by = 'admin_merchant_creation'
  );

-- POLITIQUE 1: Création de profils CLIENTS (uniquement via fonction système)
CREATE POLICY "System can insert client profiles via function" ON profiles
  FOR INSERT WITH CHECK (
    -- Vérifier que c'est un profil client
    type = 'client'
    -- ET que c'est fait via la fonction create_user_profile
    AND created_by = 'create_user_profile_function'  -- CORRIGÉ: même valeur que la fonction
    -- ET que l'utilisateur existe dans auth.users
    AND EXISTS (
      SELECT 1 FROM auth.users 
      WHERE auth.users.id = profiles.user_id
    )
  );

-- POLITIQUE 2: Création de profils MARCHANDS (uniquement par admins)
CREATE POLICY "Admins can insert merchant profiles" ON profiles
  FOR INSERT WITH CHECK (
    type = 'merchant'
    AND EXISTS (
      SELECT 1 FROM profiles admin_profile
      WHERE admin_profile.user_id = auth.uid()
      AND admin_profile.type = 'admin'
      AND admin_profile.is_active = true
    )
    -- Vérification KYC préalable
    AND created_by = 'admin_merchant_approval'
    AND EXISTS (
      SELECT 1 FROM users
      WHERE users.id = profiles.user_id
      AND users.kyc_status = 'verified'
      AND users.kyc_level >= 2
    )
  );

-- POLITIQUE 3: Création de profils ADMIN (uniquement par super-admins)
CREATE POLICY "Super admins can insert admin profiles" ON profiles
  FOR INSERT WITH CHECK (
    type = 'admin'
    AND EXISTS (
      SELECT 1 FROM profiles super_admin
      WHERE super_admin.user_id = auth.uid()
      AND super_admin.type = 'admin'
      AND super_admin.is_active = true
      -- Vérifier des permissions supplémentaires
      AND (super_admin.metadata->>'is_super_admin')::boolean = true
    )
    AND created_by = 'super_admin_nomination'
    -- Vérifications de sécurité renforcées
    AND EXISTS (
      SELECT 1 FROM users
      WHERE users.id = profiles.user_id
      AND users.kyc_status = 'verified'
      AND users.kyc_level = 3  -- Niveau maximum
      AND users.risk_score < 10  -- Score de risque très bas
    )
  );

-- Uniquement via la fonction create_user_wallet
CREATE POLICY "System can insert wallets via function only" ON wallets
  FOR INSERT WITH CHECK (
    created_by = 'create_user_wallet_function'
    -- Vérifier que le profil associé existe et est valide
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = wallets.profile_id
      AND profiles.is_active = true
    )
  );

-- MODIFIER la fonction create_user_profile pour qu'elle puisse INSERT
CREATE OR REPLACE FUNCTION create_user_profile(
  p_user_id UUID,
  p_profile_type VARCHAR(20) DEFAULT 'client'
)
RETURNS UUID
SECURITY DEFINER  -- Bypass RLS pour les INSERT
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  v_profile_id UUID;
  v_created_by TEXT;
BEGIN
  -- Déterminer qui crée le profil
  IF p_profile_type = 'client' THEN
    v_created_by := 'create_user_profile_function';  -- CORRIGÉ: même valeur que la politique RLS
  ELSIF p_profile_type = 'merchant' THEN
    v_created_by := 'admin_merchant_approval';
  ELSE
    v_created_by := 'super_admin_nomination';
  END IF;
  
  -- DEBUG: Vérifier les paramètres
  RAISE NOTICE 'Creating profile for user %, type %, created_by %', p_user_id, p_profile_type, v_created_by;
  
  INSERT INTO profiles (
    user_id,
    type,
    is_active,
    metadata,
    limits,
    created_by  -- Nouvelle colonne pour tracer la source
  ) VALUES (
    p_user_id,
    p_profile_type,
    true,
    jsonb_build_object(
      'created_via', 'system_function',
      'profile_type', p_profile_type,
      'creation_timestamp', extract(epoch from now()),
      'debug_info', 'Created by create_user_profile function'
    ),
    CASE 
      WHEN p_profile_type = 'client' THEN '{
        "daily_limit": 500000,
        "monthly_limit": 5000000,
        "single_transaction_limit": 250000,
        "daily_count": 10,
        "monthly_count": 100
      }'::jsonb
      WHEN p_profile_type = 'merchant' THEN '{
        "daily_limit": 2000000,
        "monthly_limit": 20000000,
        "single_transaction_limit": 1000000,
        "daily_count": 50,
        "monthly_count": 500
      }'::jsonb
      ELSE '{
        "daily_limit": 10000000,
        "monthly_limit": 100000000,
        "single_transaction_limit": 5000000,
        "daily_count": 1000,
        "monthly_count": 10000
      }'::jsonb
    END,
    v_created_by
  )
  RETURNING id INTO v_profile_id;
  
  -- Audit log
  INSERT INTO audit_logs (
    profile_id,
    action,
    entity_type,
    entity_id,
    metadata,
    ip_address,
    user_agent,
    severity
  ) VALUES (
    v_profile_id,
    'PROFILE_CREATED',
    'profile',
    v_profile_id,
    jsonb_build_object(
      'profile_type', p_profile_type,
      'created_by_function', 'create_user_profile',
      'user_id', p_user_id,
      'created_by_value', v_created_by
    ),
    '0.0.0.0',
    'SYSTEM_FUNCTION',
    'info'
  );
  
  RAISE NOTICE 'Profile created with ID: %', v_profile_id;
  
  RETURN v_profile_id;
EXCEPTION
  WHEN others THEN
    RAISE EXCEPTION 'Error in create_user_profile: % (SQLSTATE: %)', SQLERRM, SQLSTATE;
END;
$$;

-- MODIFIER la fonction create_user_wallet
CREATE OR REPLACE FUNCTION create_user_wallet(
  p_profile_id UUID,
  p_encrypted_pin_hash TEXT
)
RETURNS UUID
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  v_wallet_id UUID;
BEGIN
  -- DEBUG
  RAISE NOTICE 'Creating wallet for profile %', p_profile_id;
  
  INSERT INTO wallets (
    profile_id,
    encrypted_pin_hash,
    balance,
    ledger_balance,
    available_balance,
    currency,
    created_by  -- Nouvelle colonne
  ) VALUES (
    p_profile_id,
    p_encrypted_pin_hash,
    0.00,
    0.00,
    0.00,
    'XOF',
    'create_user_wallet_function'
  )
  RETURNING id INTO v_wallet_id;
  
  -- Audit log
  INSERT INTO audit_logs (
    profile_id,
    action,
    entity_type,
    entity_id,
    metadata,
    ip_address,
    user_agent,
    severity
  ) VALUES (
    p_profile_id,
    'WALLET_CREATED',
    'wallet',
    v_wallet_id,
    jsonb_build_object(
      'profile_id', p_profile_id,
      'created_by_function', 'create_user_wallet'
    ),
    '0.0.0.0',
    'SYSTEM_FUNCTION',
    'info'
  );
  
  RAISE NOTICE 'Wallet created with ID: %', v_wallet_id;
  
  RETURN v_wallet_id;
EXCEPTION
  WHEN others THEN
    RAISE EXCEPTION 'Error in create_user_wallet: % (SQLSTATE: %)', SQLERRM, SQLSTATE;
END;
$$;

-- Script pour vérifier que tout est configuré
DO $$
BEGIN
  RAISE NOTICE '=== RLS Configuration Check ===';
  
  -- Vérifier les politiques
  RAISE NOTICE 'Active policies on profiles:';
  FOR policy IN 
    SELECT policyname, permissive, roles, cmd 
    FROM pg_policies 
    WHERE schemaname = 'public' AND tablename = 'profiles'
  LOOP
    RAISE NOTICE '  - % (% for % on %)', 
      policy.policyname, 
      policy.permissive, 
      policy.roles, 
      policy.cmd;
  END LOOP;
  
  -- Vérifier les fonctions
  RAISE NOTICE 'Functions status:';
  FOR func IN 
    SELECT proname, proretset, proisstrict 
    FROM pg_proc 
    WHERE proname IN ('create_user_profile', 'create_user_wallet')
  LOOP
    RAISE NOTICE '  - % (returns set: %, strict: %)', 
      func.proname, 
      func.proretset, 
      func.proisstrict;
  END LOOP;
  
  RAISE NOTICE '=== End of RLS Check ===';
END $$;

-- =============================================
-- COMMENTAIRES SUR LES POLITIQUES
-- =============================================

COMMENT ON POLICY "Users can insert via signup function only" ON users IS 
'Les utilisateurs peuvent créer leur propre compte via le flux d\'inscription normal';

COMMENT ON POLICY "System can insert client profiles via function" ON profiles IS 
'La fonction create_user_profile peut créer des profils clients en bypassant RLS';

COMMENT ON POLICY "Admins can insert merchant profiles" ON profiles IS 
'Seuls les admins peuvent créer des profils marchands après vérification KYC';

COMMENT ON POLICY "System can insert wallets via function only" ON wallets IS 
'La fonction create_user_wallet crée les wallets avec sécurité renforcée';

-- =============================================
-- FIN DES POLITIQUES RLS CORRIGÉES
-- =============================================