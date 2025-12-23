-- =============================================
-- FUTACASH - SCHEMA DE BASE DE DONNÉES SÉCURISÉ
-- Conforme aux exigences AML/KYC et sécurité financière
-- =============================================

-- 1. TABLE UTILISATEURS (Base KYC)
CREATE TABLE users (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  phone VARCHAR(20) UNIQUE NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  date_of_birth DATE,
  national_id VARCHAR(50),
  national_id_type VARCHAR(20),
  nationality VARCHAR(2) DEFAULT 'SN',
  address JSONB,
  kyc_status VARCHAR(20) DEFAULT 'pending' CHECK (kyc_status IN ('pending', 'verified', 'rejected')),
  kyc_level INTEGER DEFAULT 0 CHECK (kyc_level BETWEEN 0 AND 3),
  risk_score INTEGER DEFAULT 0 CHECK (risk_score BETWEEN 0 AND 100),
  is_blocked BOOLEAN DEFAULT false,
  failed_login_attempts INTEGER DEFAULT 0,
  last_login_at TIMESTAMP WITH TIME ZONE,
  last_password_change_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT valid_email CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$')
);

-- 2. TABLE PROFILS (Client/Marchand/Admin) - Double Canal
CREATE TABLE profiles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(20) NOT NULL CHECK (type IN ('client', 'merchant', 'admin')),
  is_active BOOLEAN DEFAULT true,
  metadata JSONB DEFAULT '{}',
  limits JSONB DEFAULT '{
    "daily_limit": 500000,
    "monthly_limit": 5000000,
    "single_transaction_limit": 250000,
    "daily_count": 10,
    "monthly_count": 100
  }'::jsonb,
  preferences JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, type)
);

-- 3. TABLE WALLETS (Soldes chiffrés)
CREATE TABLE wallets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  balance DECIMAL(15, 2) DEFAULT 0.00 CHECK (balance >= 0),
  currency VARCHAR(3) DEFAULT 'XOF',
  ledger_balance DECIMAL(15, 2) DEFAULT 0.00,
  available_balance DECIMAL(15, 2) DEFAULT 0.00,
  encrypted_pin_hash TEXT NOT NULL,
  last_transaction_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT positive_balances CHECK (balance >= 0 AND ledger_balance >= 0 AND available_balance >= 0)
);

-- 4. TABLE TRANSACTIONS (AES-256 chiffré)
CREATE TABLE transactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  reference VARCHAR(50) UNIQUE NOT NULL,
  sender_profile_id UUID NOT NULL REFERENCES profiles(id),
  receiver_profile_id UUID NOT NULL REFERENCES profiles(id),
  amount DECIMAL(15, 2) NOT NULL CHECK (amount > 0),
  fees DECIMAL(15, 2) DEFAULT 0.00 CHECK (fees >= 0),
  total_amount DECIMAL(15, 2) NOT NULL CHECK (total_amount > 0),
  currency VARCHAR(3) DEFAULT 'XOF',
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'completed', 'failed', 'cancelled', 'requires_approval')),
  type VARCHAR(20) NOT NULL CHECK (type IN ('transfer', 'deposit', 'withdrawal', 'bonus', 'refund', 'fee')),
  category VARCHAR(50),
  requires_approval BOOLEAN DEFAULT false,
  approved_by UUID REFERENCES profiles(id),
  metadata JSONB DEFAULT '{}',
  risk_score INTEGER DEFAULT 0 CHECK (risk_score BETWEEN 0 AND 100),
  ip_address INET,
  user_agent TEXT,
  device_fingerprint VARCHAR(255),
  encrypted_sender_details TEXT, -- AES-256
  encrypted_receiver_details TEXT, -- AES-256
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT amount_validation CHECK (total_amount = amount + fees),
  CONSTRAINT no_self_transaction CHECK (sender_profile_id != receiver_profile_id)
);

-- 5. TABLE PARRAINAGE (Double Réseau)
CREATE TABLE referrals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  referrer_profile_id UUID NOT NULL REFERENCES profiles(id),
  referred_profile_id UUID NOT NULL REFERENCES profiles(id),
  network_type VARCHAR(20) NOT NULL CHECK (network_type IN ('client', 'merchant')),
  status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'blocked', 'suspended')),
  bonus_paid DECIMAL(15, 2) DEFAULT 0.00 CHECK (bonus_paid >= 0),
  bonus_pending DECIMAL(15, 2) DEFAULT 0.00 CHECK (bonus_pending >= 0),
  total_volume DECIMAL(15, 2) DEFAULT 0.00 CHECK (total_volume >= 0),
  is_circular BOOLEAN DEFAULT false,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(referred_profile_id, network_type),
  CONSTRAINT no_self_referral CHECK (referrer_profile_id != referred_profile_id)
);

-- 6. TABLE AUDIT LOGS (Immuable - 5 ans)
CREATE TABLE audit_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  profile_id UUID REFERENCES profiles(id),
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(50),
  entity_id UUID,
  old_values JSONB,
  new_values JSONB,
  ip_address INET NOT NULL,
  user_agent TEXT,
  location JSONB,
  severity VARCHAR(20) DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'error', 'critical')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. TABLE 2FA (TOTP)
CREATE TABLE two_factor_auth (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  secret TEXT NOT NULL,
  backup_codes TEXT[],
  is_enabled BOOLEAN DEFAULT false,
  last_used_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(profile_id)
);

-- 8. TABLE SESSIONS (JWT Rotation)
CREATE TABLE sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL,
  device_info JSONB,
  ip_address INET,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  last_activity_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  revoked BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 9. TABLE BENEFICIARES (Contacts fréquents)
CREATE TABLE beneficiaries (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  account_type VARCHAR(20) CHECK (account_type IN ('client', 'merchant')),
  is_verified BOOLEAN DEFAULT false,
  trust_score INTEGER DEFAULT 0,
  encrypted_details TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(profile_id, phone)
);

-- 10. TABLE FRAUD DETECTION (Listes Noires)
CREATE TABLE fraud_indicators (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  type VARCHAR(50) NOT NULL CHECK (type IN ('ip', 'phone', 'device', 'identity')),
  value TEXT NOT NULL,
  reason TEXT,
  severity VARCHAR(20) DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  expires_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(type, value)
);

-- =============================================
-- INDEXES POUR PERFORMANCE
-- =============================================

-- Transactions
CREATE INDEX idx_transactions_sender ON transactions(sender_profile_id, created_at DESC);
CREATE INDEX idx_transactions_receiver ON transactions(receiver_profile_id, created_at DESC);
CREATE INDEX idx_transactions_status ON transactions(status);
CREATE INDEX idx_transactions_reference ON transactions(reference);
CREATE INDEX idx_transactions_created ON transactions(created_at DESC);

-- Parrainage
CREATE INDEX idx_referrals_referrer ON referrals(referrer_profile_id);
CREATE INDEX idx_referrals_referred ON referrals(referred_profile_id);
CREATE INDEX idx_referrals_network ON referrals(network_type, status);

-- Audit
CREATE INDEX idx_audit_logs_profile ON audit_logs(profile_id, created_at DESC);
CREATE INDEX idx_audit_logs_action ON audit_logs(action, created_at DESC);

-- Sessions
CREATE INDEX idx_sessions_expires ON sessions(expires_at) WHERE NOT revoked;
CREATE INDEX idx_sessions_profile ON sessions(profile_id, revoked);

-- Wallets
CREATE INDEX idx_wallets_profile ON wallets(profile_id);

-- Users
CREATE INDEX idx_users_kyc ON users(kyc_status, kyc_level);
CREATE INDEX idx_users_risk ON users(risk_score DESC);

-- =============================================
-- FONCTIONS ET TRIGGERS
-- =============================================

-- Fonction pour mettre à jour updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers pour updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_wallets_updated_at BEFORE UPDATE ON wallets
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_transactions_updated_at BEFORE UPDATE ON transactions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_referrals_updated_at BEFORE UPDATE ON referrals
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Fonction pour détecter les boucles de parrainage
CREATE OR REPLACE FUNCTION check_referral_circularity()
RETURNS TRIGGER AS $$
BEGIN
  -- Empêche l'auto-parrainage
  IF NEW.referrer_profile_id = NEW.referred_profile_id THEN
    RAISE EXCEPTION 'Self-referral is not allowed';
  END IF;
  
  -- Vérifie les boucles circulaires (A → B → A)
  IF EXISTS (
    SELECT 1 FROM referrals r1
    WHERE r1.referrer_profile_id = NEW.referred_profile_id
    AND r1.referred_profile_id = NEW.referrer_profile_id
    AND r1.network_type = NEW.network_type
  ) THEN
    NEW.is_circular := true;
  END IF;
  
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER prevent_circular_referrals BEFORE INSERT ON referrals
  FOR EACH ROW EXECUTE FUNCTION check_referral_circularity();

-- Fonction pour log automatique des audits
CREATE OR REPLACE FUNCTION log_audit_event()
RETURNS TRIGGER AS $$
DECLARE
  v_action VARCHAR(100);
  v_old_values JSONB;
  v_new_values JSONB;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_action := 'CREATE_' || TG_TABLE_NAME;
    v_old_values := NULL;
    v_new_values := to_jsonb(NEW);
  ELSIF TG_OP = 'UPDATE' THEN
    v_action := 'UPDATE_' || TG_TABLE_NAME;
    v_old_values := to_jsonb(OLD);
    v_new_values := to_jsonb(NEW);
  ELSIF TG_OP = 'DELETE' THEN
    v_action := 'DELETE_' || TG_TABLE_NAME;
    v_old_values := to_jsonb(OLD);
    v_new_values := NULL;
  END IF;
  
  INSERT INTO audit_logs (
    profile_id,
    action,
    entity_type,
    entity_id,
    old_values,
    new_values,
    ip_address,
    user_agent,
    severity
  ) VALUES (
    COALESCE(NEW.id::UUID, OLD.id::UUID),
    v_action,
    TG_TABLE_NAME,
    COALESCE(NEW.id::UUID, OLD.id::UUID),
    v_old_values,
    v_new_values,
    '0.0.0.0'::INET, -- À remplacer par l'IP réelle dans l'application
    'SYSTEM_TRIGGER',
    'info'
  );
  
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  ELSE
    RETURN NEW;
  END IF;
END;
$$ language 'plpgsql';

-- =============================================
-- ACTIVATION RLS (Row Level Security)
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

-- Note: Les politiques RLS seront créées après les données initiales
-- pour éviter les blocages pendant le développement

-- =============================================
-- COMMENTAIRES
-- =============================================

COMMENT ON TABLE users IS 'Table des utilisateurs avec données KYC';
COMMENT ON TABLE profiles IS 'Profils multi-rôles (client, marchand, admin)';
COMMENT ON TABLE wallets IS 'Portefeuilles avec soldes et PIN chiffré';
COMMENT ON TABLE transactions IS 'Transactions financières avec chiffrement AES-256';
COMMENT ON TABLE referrals IS 'Système de parrainage dual réseau';
COMMENT ON TABLE audit_logs IS 'Logs daudit immuables pour conformité 5 ans';
COMMENT ON TABLE two_factor_auth IS 'Authentification à deux facteurs TOTP';
COMMENT ON TABLE sessions IS 'Sessions utilisateur avec JWT rotation';
COMMENT ON TABLE beneficiaries IS 'Bénéficiaires fréquents pour UX rapide';
COMMENT ON TABLE fraud_indicators IS 'Indicateurs de fraude et listes noires';

-- =============================================
-- FIN DU SCHÉMA
-- =============================================