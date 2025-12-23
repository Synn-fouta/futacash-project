import { createClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

// =============================================
// VALEURS FORCÉES - PAS DE process.env
// =============================================

// PROJET SUPABASE RÉEL
const supabaseUrl = 'https://esjpqxqzsbhfvcxrudrc.supabase.co';
const supabaseAnonKey = 'sb_publishable_YeDC61Q6x8CWWq_10ZCWrQ_L-HZPxu2';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVzanBxeHF6c2JoZnZjeHJ1ZHJjIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2NjI1NTEzNSwiZXhwIjoxNzY2MjU1MTM1fQ.3cunwj6SVPn2vIv0PZpBH30ewyQUtTIpL9eofr3DcCQ';

console.log('🚀 [SUPABASE] Client créé avec:', {
  url: supabaseUrl,
  anonKey: supabaseAnonKey.substring(0, 20) + '...',
  serviceKey: supabaseServiceKey.substring(0, 20) + '...'
});

// =============================================
// CLIENT SUPABASE PRINCIPAL (POUR USAGE SERVER-SIDE)
// =============================================

// NOTE: Ce client est principalement pour les composants Server-Side
// Pour les composants Client-Side, utiliser createBrowserClient du fichier client.ts
export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
    flowType: 'pkce',
    storage: {
      getItem: (key) => {
        if (typeof window === 'undefined') return null;
        // Essayer localStorage d'abord
        try {
          return localStorage.getItem(key);
        } catch {
          // Fallback à sessionStorage si localStorage bloqué
          return sessionStorage.getItem(key);
        }
      },
      setItem: (key, value) => {
        if (typeof window === 'undefined') return;
        try {
          localStorage.setItem(key, value);
        } catch {
          sessionStorage.setItem(key, value);
        }
      },
      removeItem: (key) => {
        if (typeof window === 'undefined') return;
        try {
          localStorage.removeItem(key);
        } catch {
          sessionStorage.removeItem(key);
        }
      }
    },
    storageKey: 'futacash-auth',
    debug: process.env.NODE_ENV === 'development', // Debug seulement en dev
  },
  global: {
    headers: {
      'X-Client-Info': 'futacash-web@1.0.0',
    }
  },
});

// =============================================
// CLIENT ADMIN (pour opérations sécurisées)
// =============================================

export const supabaseAdmin = createClient<Database>(supabaseUrl, supabaseServiceKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
  global: {
    headers: {
      'apikey': supabaseServiceKey,
      'Authorization': `Bearer ${supabaseServiceKey}`,
      'X-Client-Info': 'futacash-admin@1.0.0'
    }
  }
});

// =============================================
// FONCTIONS DE DEBUG SESSION AMÉLIORÉES
// =============================================

/**
 * Debug complet de la session avec vérification de token
 */
export const checkAuthSession = async () => {
  try {
    const { data, error } = await supabase.auth.getSession();
    
    const result = {
      hasSession: !!data.session,
      user: data.session?.user?.id,
      email: data.session?.user?.email,
      expiresAt: data.session?.expires_at,
      expiresIn: data.session?.expires_at ? 
        Math.floor((data.session.expires_at * 1000 - Date.now()) / 1000) + 's' : 'N/A',
      error: error?.message,
      tokenPresent: !!data.session?.access_token
    };
    
    console.log('🔐 [AUTH DEBUG] Session:', result);
    
    // Vérifier les cookies si en browser
    if (typeof window !== 'undefined') {
      console.log('🍪 [AUTH DEBUG] Cookies présents:', {
        accessToken: document.cookie.includes('sb-access-token'),
        refreshToken: document.cookie.includes('sb-refresh-token'),
        allCookies: document.cookie.split(';').map(c => c.trim()).filter(c => c.includes('sb-'))
      });
    }
    
    return { data, error, debug: result };
  } catch (error: any) {
    console.error('❌ [AUTH DEBUG] Erreur:', error);
    return { data: null, error, debug: { error: error.message } };
  }
};

/**
 * Vérifie si le token est valide en testant une requête API
 */
export const validateAuthToken = async () => {
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    
    if (!sessionData.session?.access_token) {
      return { valid: false, reason: 'No token found' };
    }
    
    // Tester le token avec une requête simple
    const { error } = await supabase
      .from('users')
      .select('count')
      .limit(1);
    
    if (error?.code === '401') {
      return { valid: false, reason: 'Token rejected (401)', error };
    }
    
    return { valid: true };
  } catch (error: any) {
    return { valid: false, reason: error.message };
  }
};

/**
 * Force la vérification et refresh de la session
 */
export const refreshAuthSession = async () => {
  console.log('🔄 [AUTH] Refresh session...');
  const { data, error } = await supabase.auth.refreshSession();
  
  console.log('🔄 [AUTH] Refresh résultat:', {
    success: !error,
    hasSession: !!data.session,
    user: data.session?.user?.id,
    tokenRefreshed: !!data.session?.access_token
  });
  
  return { data, error };
};

// =============================================
// FONCTION POUR RÉINITIALISER LA SESSION (FIX 401)
// =============================================

/**
 * Réinitialise complètement la session en cas d'erreur 401
 */
export const resetAuthSession = async () => {
  console.log('🔄 [AUTH] Réinitialisation complète de la session...');
  
  try {
    // 1. Déconnexion pour nettoyer
    await supabase.auth.signOut();
    
    // 2. Nettoyer manuellement les cookies
    if (typeof window !== 'undefined') {
      document.cookie.split(';').forEach(cookie => {
        const name = cookie.split('=')[0].trim();
        if (name.includes('sb-')) {
          document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
        }
      });
      
      // 3. Nettoyer le localStorage/sessionStorage
      const keysToRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key?.includes('supabase') || key?.includes('sb-')) {
          keysToRemove.push(key);
        }
      }
      
      keysToRemove.forEach(key => {
        localStorage.removeItem(key);
        sessionStorage.removeItem(key);
      });
    }
    
    console.log('✅ [AUTH] Session réinitialisée');
    return { success: true };
  } catch (error) {
    console.error('❌ [AUTH] Erreur réinitialisation:', error);
    return { success: false, error };
  }
};

/**
 * Crée un nouveau client avec des paramètres optimisés
 */
export const createOptimizedClient = () => {
  console.log('🔧 [SUPABASE] Création client optimisé');
  
  return createClient<Database>(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      flowType: 'pkce',
      storageKey: 'futacash-auth-optimized',
      debug: false,
      storage: {
        getItem: (key) => {
          if (typeof window === 'undefined') return null;
          return localStorage.getItem(key) || sessionStorage.getItem(key);
        },
        setItem: (key, value) => {
          if (typeof window === 'undefined') return;
          try {
            localStorage.setItem(key, value);
          } catch {
            sessionStorage.setItem(key, value);
          }
        },
        removeItem: (key) => {
          if (typeof window === 'undefined') return;
          localStorage.removeItem(key);
          sessionStorage.removeItem(key);
        }
      }
    },
    global: {
      headers: {
        'X-Client-Info': 'futacash-optimized@1.0.0',
        'X-Request-ID': Date.now().toString()
      }
    }
  });
};

// =============================================
// TYPES UTILITAIRES (inchangés)
// =============================================

export type User = Database['public']['Tables']['users']['Row'];
export type Profile = Database['public']['Tables']['profiles']['Row'];
export type Transaction = Database['public']['Tables']['transactions']['Row'];
export type Referral = Database['public']['Tables']['referrals']['Row'];
export type Wallet = Database['public']['Tables']['wallets']['Row'];
export type AuditLog = Database['public']['Tables']['audit_logs']['Row'];

// Types pour les insertions
export type UserInsert = Database['public']['Tables']['users']['Insert'];
export type ProfileInsert = Database['public']['Tables']['profiles']['Insert'];
export type TransactionInsert = Database['public']['Tables']['transactions']['Insert'];
export type WalletInsert = Database['public']['Tables']['wallets']['Insert'];

// Types pour les mises à jour
export type UserUpdate = Database['public']['Tables']['users']['Update'];
export type ProfileUpdate = Database['public']['Tables']['profiles']['Update'];

// Types pour les fonctions
export type CreateUserProfileArgs = Database['public']['Functions']['create_user_profile']['Args'];
export type CreateUserWalletArgs = Database['public']['Functions']['create_user_wallet']['Args'];

// =============================================
// FONCTIONS UTILITAIRES (avec logs améliorés)
// =============================================

/**
 * Teste la connexion à Supabase avec vérification de token
 */
export const checkSupabaseConnection = async (client = supabase) => {
  try {
    console.log('🔌 [SUPABASE] Test de connexion...');
    
    // Test 1: Vérifier la session d'abord
    const { data: authData, error: authError } = await client.auth.getSession();
    
    if (authError) {
      console.error('❌ [SUPABASE] Erreur Auth API:', authError);
      return { 
        connected: false, 
        authError: true,
        message: `Auth error: ${authError.message}`,
        error: authError.message
      };
    }
    
    const hasValidSession = !!authData.session?.access_token;
    console.log('✅ [SUPABASE] Auth API OK, session valide:', hasValidSession);
    
    // Test 2: API REST (avec timeout)
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    
    try {
      const { data, error } = await client
        .from('users')
        .select('count')
        .limit(1)
        .abortSignal(controller.signal);
      
      clearTimeout(timeoutId);
      
      if (error) {
        console.error('❌ [SUPABASE] Erreur REST API:', {
          code: error.code,
          message: error.message,
          details: error.details,
          hint: error.hint
        });
        
        // Spécifique pour les erreurs 401
        if (error.code === '401' || error.message.includes('401')) {
          return { 
            connected: false, 
            authError: true,
            message: 'Authentication failed (401)',
            error: 'Token invalide ou expiré',
            hasSessionButInvalid: hasValidSession
          };
        }
        
        return { 
          connected: false, 
          authError: false,
          message: 'Auth works but REST API failed',
          error: error.message,
          hasSession: hasValidSession
        };
      }
      
      console.log('✅ [SUPABASE] Connexion complète réussie!');
      return { 
        connected: true, 
        message: 'Supabase connection successful',
        count: data?.[0]?.count || 0,
        hasSession: hasValidSession
      };
    } catch (fetchError: any) {
      console.error('❌ [SUPABASE] Timeout ou erreur fetch:', fetchError);
      return { 
        connected: false, 
        authError: false,
        message: 'Fetch timeout or error',
        error: fetchError.message,
        hasSession: hasValidSession
      };
    }
  } catch (error: any) {
    console.error('❌ [SUPABASE] Test de connexion échoué:', error);
    return { 
      connected: false, 
      authError: true,
      message: `Connection failed: ${error.message || 'Unknown error'}`,
      error: error.message,
      hasSession: false
    };
  }
};

/**
 * Récupère un utilisateur avec son profil (avec gestion d'erreur 401)
 */
export const getUserWithProfile = async (userId: string) => {
  console.log(`[SUPABASE] getUserWithProfile('${userId}')`);
  
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select(`
        *,
        user:users(*)
      `)
      .eq('user_id', userId)
      .single();

    if (error?.code === '401') {
      console.error('❌ [SUPABASE] Erreur 401 dans getUserWithProfile');
      // Tenter un refresh de session
      await refreshAuthSession();
      throw new Error('Session expirée, veuillez vous reconnecter');
    }

    return { data, error };
  } catch (error: any) {
    console.error(`❌ [SUPABASE] Erreur getUserWithProfile:`, error);
    return { data: null, error };
  }
};

/**
 * Récupère un profil avec son wallet (avec gestion d'erreur 401)
 */
export const getProfileWithWallet = async (profileId: string) => {
  console.log(`[SUPABASE] getProfileWithWallet('${profileId}')`);
  
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select(`
        *,
        wallets(*)
      `)
      .eq('id', profileId)
      .single();

    if (error?.code === '401') {
      console.error('❌ [SUPABASE] Erreur 401 dans getProfileWithWallet');
      throw new Error('Authentication required');
    }

    return { data, error };
  } catch (error: any) {
    console.error(`❌ [SUPABASE] Erreur getProfileWithWallet:`, error);
    return { data: null, error };
  }
};

// =============================================
// FONCTIONS CRITIQUES POUR LE PROBLÈME 401
// =============================================

/**
 * Teste une requête simple pour vérifier les permissions
 */
export const testDatabaseAccess = async () => {
  console.log('🧪 [SUPABASE] Test d\'accès à la base...');
  
  // Test 1: Sans authentification (juste avec anon key)
  const testClient = createClient(supabaseUrl, supabaseAnonKey);
  
  const { data: publicData, error: publicError } = await testClient
    .from('users')
    .select('count')
    .limit(1);
  
  console.log('🔓 [SUPABASE] Test sans auth:', {
    success: !publicError,
    error: publicError?.message
  });
  
  // Test 2: Avec session courante
  const { data: authData, error: authError } = await supabase.auth.getSession();
  
  if (authData.session) {
    const { data: authTestData, error: authTestError } = await supabase
      .from('users')
      .select('count')
      .limit(1)
      .eq('id', authData.session.user.id);
    
    console.log('🔐 [SUPABASE] Test avec auth:', {
      success: !authTestError,
      error: authTestError?.message,
      hasToken: !!authData.session.access_token
    });
    
    return {
      publicAccess: !publicError,
      authenticatedAccess: !authTestError,
      hasSession: !!authData.session,
      errors: {
        public: publicError?.message,
        authenticated: authTestError?.message
      }
    };
  }
  
  return {
    publicAccess: !publicError,
    authenticatedAccess: false,
    hasSession: false,
    errors: {
      public: publicError?.message,
      authenticated: 'No session'
    }
  };
};

/**
 * Diagnostique le problème d'authentification
 */
export const diagnoseAuthIssue = async () => {
  console.log('🔍 [SUPABASE] Diagnostic d\'authentification...');
  
  const results = {
    cookies: {
      hasAccessToken: false,
      hasRefreshToken: false
    },
    session: {
      exists: false,
      userId: null as string | null,
      tokenValid: false
    },
    apiTest: {
      public: false,
      authenticated: false
    },
    recommendations: [] as string[]
  };
  
  // 1. Vérifier les cookies
  if (typeof window !== 'undefined') {
    results.cookies.hasAccessToken = document.cookie.includes('sb-access-token');
    results.cookies.hasRefreshToken = document.cookie.includes('sb-refresh-token');
  }
  
  // 2. Vérifier la session
  const { data: sessionData } = await supabase.auth.getSession();
  results.session.exists = !!sessionData.session;
  results.session.userId = sessionData.session?.user?.id || null;
  
  // 3. Tester l'API
  const connectionTest = await checkSupabaseConnection();
  results.apiTest.public = connectionTest.connected;
  results.apiTest.authenticated = connectionTest.hasSession || false;
  results.session.tokenValid = !connectionTest.authError;
  
  // 4. Générer des recommandations
  if (!results.cookies.hasAccessToken) {
    results.recommendations.push('Les cookies d\'authentification sont manquants');
  }
  
  if (results.session.exists && !results.session.tokenValid) {
    results.recommendations.push('La session existe mais le token est invalide ou expiré');
  }
  
  if (!results.apiTest.authenticated && results.session.exists) {
    results.recommendations.push('Problème de permissions RLS (Row Level Security)');
  }
  
  console.log('📋 [SUPABASE] Diagnostic complet:', results);
  return results;
};

// =============================================
// FONCTIONS POUR RÉSOUDRE LE PROBLÈME 401
// =============================================

/**
 * Réessaie une requête avec plusieurs tentatives et refresh de token
 */
export const retryWithTokenRefresh = async <T>(
  operation: () => Promise<T>,
  maxRetries = 2
): Promise<T> => {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`🔄 [SUPABASE] Tentative ${attempt}/${maxRetries}`);
      return await operation();
    } catch (error: any) {
      console.warn(`⚠️ [SUPABASE] Erreur tentative ${attempt}:`, error.message);
      
      // Si c'est une erreur 401 et qu'il reste des tentatives
      if (error.message.includes('401') && attempt < maxRetries) {
        console.log('🔄 [SUPABASE] Tentative de refresh du token...');
        await refreshAuthSession();
        await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
        continue;
      }
      
      throw error;
    }
  }
  
  throw new Error('Toutes les tentatives ont échoué');
};

// =============================================
// ANCIENNES FONCTIONS (inchangées sauf logs)
// =============================================

/**
 * INSERTION SÉCURISÉE D'UTILISATEUR (pour signup)
 * Utilise supabaseAdmin pour bypass RLS temporairement
 */
export const secureUserInsert = async (
  userId: string,
  email: string,
  phone: string,
  fullName: string,
  referralCode?: string
) => {
  console.log(`[SUPABASE] secureUserInsert pour:`, { userId, email });
  
  try {
    // OPTION 1: Via supabaseAdmin (bypass RLS)
    const { data, error } = await supabaseAdmin
      .from('users')
      .insert({
        id: userId,
        email: email,
        phone: phone || '',
        full_name: fullName || 'Utilisateur',
        kyc_status: 'pending',
        kyc_level: 0,
        risk_score: 0,
        is_blocked: false,
        failed_login_attempts: 0,
        created_by: 'signup_system',
        nationality: 'SN',
        date_of_birth: null,
        national_id: null,
        national_id_type: null,
        address: null,
        last_login_at: null,
        last_password_change_at: null,
      })
      .select()
      .single();
    
    if (error) {
      console.error('❌ [SUPABASE] secureUserInsert échoué:', error);
      
      // OPTION 2: Fallback avec supabase normal (si RLS corrigé)
      console.log('🔄 [SUPABASE] Tentative fallback avec client normal...');
      const { data: fallbackData, error: fallbackError } = await supabase
        .from('users')
        .insert({
          id: userId,
          email: email,
          phone: phone || '',
          full_name: fullName || 'Utilisateur',
          kyc_status: 'pending',
          kyc_level: 0,
          risk_score: 0,
          is_blocked: false,
          failed_login_attempts: 0,
          created_by: 'signup_system',
          nationality: 'SN',
        } as any) // Type assertion temporaire
        .select()
        .single();
      
      if (fallbackError) {
        throw new Error(`Double échec: 1) ${error.message}, 2) ${fallbackError.message}`);
      }
      
      console.log('✅ [SUPABASE] User créé via fallback');
      return { data: fallbackData, error: null };
    }
    
    console.log('✅ [SUPABASE] User créé via admin client');
    return { data, error: null };
    
  } catch (error: any) {
    console.error('💥 [SUPABASE] secureUserInsert erreur fatale:', error);
    return { data: null, error };
  }
};

// =============================================
// EXÉCUTION DE DIAGNOSTIC AU CHARGEMENT (DEV)
// =============================================

if (typeof window !== 'undefined') {
  // En mode développement seulement
  if (process.env.NODE_ENV === 'development') {
    // Attendre que la page soit chargée
    window.addEventListener('load', () => {
      setTimeout(async () => {
        console.log('🔧 [SUPABASE] Diagnostic automatique...');
        
        // Vérifier si on a des erreurs 401 dans la console
        const has401Errors = Array.from(document.querySelectorAll('.console-message'))
          .some(el => el.textContent?.includes('401'));
        
        if (has401Errors) {
          console.warn('⚠️ [SUPABASE] Erreurs 401 détectées, lancement du diagnostic...');
          await diagnoseAuthIssue();
        }
      }, 3000);
    });
  }
}