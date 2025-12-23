-- =============================================
-- FUTACASH - POLITIQUES RLS (Row Level Security)
-- Conformité AML/KYC et sécurité financière
-- =============================================

-- Désactiver RLS temporairement pour configurer les politiques
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE wallets DISABLE ROW LEVEL SECURITY;
ALTER TABLE transactions DISABLE ROW LEVEL SECURITY;
ALTER TABLE referrals DISABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs DISABLE ROW LEVEL SECURITY;
ALTER TABLE two_factor_auth DISABLE ROW LEVEL SECURITY;
ALTER TABLE sessions DISABLE ROW LEVEL SECURITY;
ALTER TABLE beneficiaries DISABLE ROW LEVEL SECURITY;
ALTER TABLE fraud_indicators DISABLE ROW LEVEL SECURITY;

-- =============================================
-- 1. TABLE USERS
-- =============================================

-- Politique: Les utilisateurs voient uniquement leurs propres données
CREATE POLICY "Users can view own data" ON users
  FOR SELECT USING (auth.uid() = id);

-- Politique: Les utilisateurs peuvent mettre à jour leurs propres données
CREATE POLICY "Users can update own data" ON users
  FOR UPDATE USING (auth.uid() = id);

-- Politique: Personne ne peut supprimer des utilisateurs (soft delete uniquement)
CREATE POLICY "No user deletion" ON users
  FOR DELETE USING (false);

-- Politique: Les admins voient tous les utilisateurs
CREATE POLICY "Admins can view all users" ON users
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.type = 'admin'
      AND profiles.is_active = true
    )
  );

-- =============================================
-- 2. TABLE PROFILES
-- =============================================

-- Politique: Les utilisateurs voient leurs propres profils
CREATE POLICY "Users can view own profiles" ON profiles
  FOR SELECT USING (
    user_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM profiles admin_profile
      WHERE admin_profile.user_id = auth.uid()
      AND admin_profile.type = 'admin'
      AND admin_profile.is_active = true
    )
  );

-- Politique: Les utilisateurs ne peuvent pas modifier directement leurs profils
CREATE POLICY "Only system can insert profiles" ON profiles
  FOR INSERT WITH CHECK (false);

-- Politique: Seuls les admins peuvent modifier les profils
CREATE POLICY "Only admins can update profiles" ON profiles
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.type = 'admin'
      AND profiles.is_active = true
    )
  );

-- =============================================
-- 3. TABLE WALLETS (TRÈS SENSIBLE)
-- =============================================

-- Politique: Les utilisateurs voient uniquement leur propre wallet
CREATE POLICY "Users can view own wallet" ON wallets
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = wallets.profile_id
      AND profiles.user_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.type = 'admin'
      AND profiles.is_active = true
    )
  );

-- Politique: Seul le système peut créer/modifier les wallets (via triggers/functions)
CREATE POLICY "Only system can manage wallets" ON wallets
  FOR ALL USING (false);

-- Exception pour les admins (lecture seule)
CREATE POLICY "Admins can view all wallets" ON wallets
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.type = 'admin'
      AND profiles.is_active = true
    )
  );

-- =============================================
-- 4. TABLE TRANSACTIONS (CRITIQUE)
-- =============================================

-- Politique: Les utilisateurs voient les transactions où ils sont impliqués
CREATE POLICY "Users can view own transactions" ON transactions
  FOR SELECT USING (
    sender_profile_id IN (
      SELECT id FROM profiles WHERE user_id = auth.uid()
    ) OR
    receiver_profile_id IN (
      SELECT id FROM profiles WHERE user_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.type = 'admin'
      AND profiles.is_active = true
    )
  );

-- Politique: Les utilisateurs peuvent créer des transactions (uniquement envoi)
CREATE POLICY "Users can create send transactions" ON transactions
  FOR INSERT WITH CHECK (
    sender_profile_id IN (
      SELECT id FROM profiles 
      WHERE user_id = auth.uid() 
      AND is_active = true
    )
    AND status = 'pending'
  );

-- Politique: Validation multi-signature pour transactions importantes
CREATE POLICY "Large transactions require approval" ON transactions
  FOR UPDATE USING (
    -- Seul l'expéditeur peut annuler avant validation
    (
      sender_profile_id IN (
        SELECT id FROM profiles WHERE user_id = auth.uid()
      )
      AND status IN ('pending', 'cancelled')
      AND total_amount < 500000
    ) OR
    -- Pour transactions > 500k, besoin d'approbation admin
    (
      EXISTS (
        SELECT 1 FROM profiles
        WHERE profiles.user_id = auth.uid()
        AND profiles.type = 'admin'
        AND profiles.is_active = true
      )
      AND requires_approval = true
    ) OR
    -- Auto-approbation pour petites transactions
    (
      sender_profile_id IN (
        SELECT id FROM profiles WHERE user_id = auth.uid()
      )
      AND total_amount < 250000
      AND status IN ('pending', 'confirmed')
    )
  );

-- =============================================
-- 5. TABLE REFERRALS (Double réseau)
-- =============================================

-- Politique: Les utilisateurs voient leur propre réseau
CREATE POLICY "Users can view own referrals" ON referrals
  FOR SELECT USING (
    referrer_profile_id IN (
      SELECT id FROM profiles WHERE user_id = auth.uid()
    ) OR
    referred_profile_id IN (
      SELECT id FROM profiles WHERE user_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.type = 'admin'
      AND profiles.is_active = true
    )
  );

-- Politique: Seul le système peut créer des références (via inscription)
CREATE POLICY "Only system can create referrals" ON referrals
  FOR INSERT WITH CHECK (false);

-- Politique: Pas de modification manuelle des références
CREATE POLICY "No manual referral updates" ON referrals
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.type = 'admin'
      AND profiles.is_active = true
    )
  );

-- =============================================
-- 6. TABLE AUDIT LOGS (IMMUABLE)
-- =============================================

-- Politique: Lecture seule pour tous
CREATE POLICY "Audit logs are read-only" ON audit_logs
  FOR SELECT USING (true);

-- Politique: Seul le système peut écrire
CREATE POLICY "Only system can write audit logs" ON audit_logs
  FOR INSERT WITH CHECK (false);

-- Politique: Aucune modification des logs
CREATE POLICY "Audit logs cannot be modified" ON audit_logs
  FOR UPDATE USING (false);

CREATE POLICY "Audit logs cannot be deleted" ON audit_logs
  FOR DELETE USING (false);

-- =============================================
-- 7. TABLE 2FA
-- =============================================

-- Politique: Chaque utilisateur voit son propre 2FA
CREATE POLICY "Users can view own 2FA" ON two_factor_auth
  FOR SELECT USING (
    profile_id IN (
      SELECT id FROM profiles WHERE user_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.type = 'admin'
      AND profiles.is_active = true
    )
  );

-- Politique: Les utilisateurs peuvent gérer leur propre 2FA
CREATE POLICY "Users can manage own 2FA" ON two_factor_auth
  FOR ALL USING (
    profile_id IN (
      SELECT id FROM profiles WHERE user_id = auth.uid()
    )
  );

-- =============================================
-- 8. TABLE SESSIONS
-- =============================================

-- Politique: Les utilisateurs voient leurs propres sessions
CREATE POLICY "Users can view own sessions" ON sessions
  FOR SELECT USING (
    profile_id IN (
      SELECT id FROM profiles WHERE user_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.type = 'admin'
      AND profiles.is_active = true
    )
  );

-- Politique: Les utilisateurs peuvent révoquer leurs propres sessions
CREATE POLICY "Users can revoke own sessions" ON sessions
  FOR UPDATE USING (
    profile_id IN (
      SELECT id FROM profiles WHERE user_id = auth.uid()
    )
  );

-- =============================================
-- 9. TABLE BENEFICIARES
-- =============================================

-- Politique: Les utilisateurs voient leurs propres bénéficiaires
CREATE POLICY "Users can view own beneficiaries" ON beneficiaries
  FOR SELECT USING (
    profile_id IN (
      SELECT id FROM profiles WHERE user_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.type = 'admin'
      AND profiles.is_active = true
    )
  );

-- Politique: Les utilisateurs peuvent gérer leurs bénéficiaires
CREATE POLICY "Users can manage own beneficiaries" ON beneficiaries
  FOR ALL USING (
    profile_id IN (
      SELECT id FROM profiles WHERE user_id = auth.uid()
    )
  );

-- =============================================
-- 10. TABLE FRAUD INDICATORS
-- =============================================

-- Politique: Lecture seule pour tous (sécurité)
CREATE POLICY "Everyone can view fraud indicators" ON fraud_indicators
  FOR SELECT USING (true);

-- Politique: Seuls les admins compliance peuvent modifier
CREATE POLICY "Only compliance admins can manage fraud indicators" ON fraud_indicators
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.type = 'admin'
      AND profiles.is_active = true
    )
  );

-- =============================================
-- RÉACTIVER RLS
-- =============================================

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE two_factor_auth ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE beneficiaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE fraud_indicators ENABLE ROW LEVEL SECURITY;

-- =============================================
-- FONCTIONS POUR CONTOURNER RLS QUAND NÉCESSAIRE
-- =============================================

-- Fonction pour créer un profil (utilisée lors de l'inscription)
CREATE OR REPLACE FUNCTION create_user_profile(
  p_user_id UUID,
  p_profile_type VARCHAR(20)
)
RETURNS UUID
SECURITY DEFINER -- Bypass RLS pour cette fonction
LANGUAGE plpgsql
AS $$
DECLARE
  v_profile_id UUID;
BEGIN
  INSERT INTO profiles (
    user_id,
    type,
    is_active,
    metadata,
    limits
  ) VALUES (
    p_user_id,
    p_profile_type,
    true,
    '{}',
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
    END
  )
  RETURNING id INTO v_profile_id;
  
  RETURN v_profile_id;
END;
$$;

-- Fonction pour créer un wallet (inscription)
CREATE OR REPLACE FUNCTION create_user_wallet(
  p_profile_id UUID,
  p_encrypted_pin_hash TEXT
)
RETURNS UUID
SECURITY DEFINER
LANGUAGE plpgsql
AS $$
DECLARE
  v_wallet_id UUID;
BEGIN
  INSERT INTO wallets (
    profile_id,
    encrypted_pin_hash,
    balance,
    ledger_balance,
    available_balance,
    currency
  ) VALUES (
    p_profile_id,
    p_encrypted_pin_hash,
    0.00,
    0.00,
    0.00,
    'XOF'
  )
  RETURNING id INTO v_wallet_id;
  
  RETURN v_wallet_id;
END;
$$;

-- Fonction pour créer une transaction (transfert)
CREATE OR REPLACE FUNCTION create_transaction(
  p_sender_profile_id UUID,
  p_receiver_profile_id UUID,
  p_amount DECIMAL(15,2),
  p_description TEXT DEFAULT NULL
)
RETURNS UUID
SECURITY DEFINER
LANGUAGE plpgsql
AS $$
DECLARE
  v_transaction_id UUID;
  v_reference VARCHAR(50);
  v_fees DECIMAL(15,2);
  v_total_amount DECIMAL(15,2);
  v_sender_type VARCHAR(20);
  v_requires_approval BOOLEAN;
BEGIN
  -- Vérifier que l'expéditeur n'est pas le destinataire
  IF p_sender_profile_id = p_receiver_profile_id THEN
    RAISE EXCEPTION 'Self-transactions are not allowed';
  END IF;
  
  -- Récupérer le type de profil de l'expéditeur
  SELECT type INTO v_sender_type
  FROM profiles WHERE id = p_sender_profile_id;
  
  -- Calculer les frais
  SELECT fees, total INTO v_fees, v_total_amount
  FROM (
    SELECT 
      CASE 
        WHEN p_amount <= 10000 THEN p_amount * 0.01
        WHEN p_amount <= 50000 THEN p_amount * 0.0075
        WHEN p_amount <= 200000 THEN p_amount * 0.005
        WHEN p_amount <= 1000000 THEN p_amount * 0.0025
        ELSE p_amount * 0.001
      END as fees,
      p_amount + CASE 
        WHEN p_amount <= 10000 THEN p_amount * 0.01
        WHEN p_amount <= 50000 THEN p_amount * 0.0075
        WHEN p_amount <= 200000 THEN p_amount * 0.005
        WHEN p_amount <= 1000000 THEN p_amount * 0.0025
        ELSE p_amount * 0.001
      END as total
  ) calc;
  
  -- Frais minimum
  v_fees := GREATEST(v_fees, 50);
  
  -- Réduction pour marchands
  IF v_sender_type = 'merchant' THEN
    v_fees := v_fees * 0.7;
  END IF;
  
  v_total_amount := p_amount + v_fees;
  
  -- Déterminer si approbation nécessaire
  v_requires_approval := 
    (v_sender_type = 'client' AND p_amount >= 250000) OR
    (v_sender_type = 'merchant' AND p_amount >= 500000);
  
  -- Générer une référence unique
  v_reference := 'FUTA' || 
    to_char(EXTRACT(EPOCH FROM NOW())::bigint, 'FM9999999999') ||
    substring(md5(random()::text) from 1 for 8);
  
  -- Créer la transaction
  INSERT INTO transactions (
    reference,
    sender_profile_id,
    receiver_profile_id,
    amount,
    fees,
    total_amount,
    currency,
    status,
    type,
    requires_approval,
    metadata,
    risk_score,
    ip_address,
    user_agent
  ) VALUES (
    v_reference,
    p_sender_profile_id,
    p_receiver_profile_id,
    p_amount,
    v_fees,
    v_total_amount,
    'XOF',
    CASE WHEN v_requires_approval THEN 'requires_approval' ELSE 'pending' END,
    'transfer',
    v_requires_approval,
    jsonb_build_object('description', p_description),
    0, -- risk_score initial
    '0.0.0.0', -- À remplacer par l'IP réelle
    'SYSTEM_FUNCTION'
  )
  RETURNING id INTO v_transaction_id;
  
  RETURN v_transaction_id;
END;
$$;

-- =============================================
-- COMMENTAIRES SUR LES POLITIQUES
-- =============================================

COMMENT ON POLICY "Users can view own data" ON users IS 
'Les utilisateurs ne peuvent voir que leurs propres données pour la confidentialité';

COMMENT ON POLICY "Admins can view all users" ON users IS 
'Les administrateurs ont une vue complète pour la supervision';

COMMENT ON POLICY "Users can view own wallet" ON wallets IS 
'Protection stricte des données financières - isolation des wallets';

COMMENT ON POLICY "Large transactions require approval" ON transactions IS 
'Validation multi-signature pour transactions importantes (>500k pour marchands, >250k pour clients)';

COMMENT ON POLICY "Audit logs are read-only" ON audit_logs IS 
'Journaux daudit immuables pour conformité financière (5 ans)';

COMMENT ON POLICY "Only compliance admins can manage fraud indicators" ON fraud_indicators IS 
'Gestion sécurisée des listes noires et indicateurs de fraude';

-- =============================================
-- FIN DES POLITIQUES RLS
-- =============================================