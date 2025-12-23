'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from './supabase';
import { toast } from 'sonner';

// Types pour les profils
export type ProfileType = 'client' | 'merchant' | 'admin';
export interface UserProfile {
  id: string;
  user_id: string;
  type: ProfileType;
  is_active: boolean;
  metadata: any;
  limits: {
    daily_limit: number;
    monthly_limit: number;
    single_transaction_limit: number;
    daily_count: number;
    monthly_count: number;
  };
  created_at: string;
  user?: {
    email: string;
    phone: string;
    full_name: string;
    kyc_status: string;
    kyc_level: number;
  };
  wallet?: {
    balance: number;
    available_balance: number;
    currency: string;
  };
}

export interface AuthUser {
  id: string;
  email: string;
  phone: string;
  full_name: string;
  kyc_status: 'pending' | 'verified' | 'rejected';
  kyc_level: number;
  is_fallback?: boolean;
}

interface AuthContextType {
  user: AuthUser | null;
  activeProfile: UserProfile | null;
  profiles: UserProfile[];
  isLoading: boolean;
  isAuthenticated: boolean;
  switchProfile: (profileId: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  requires2FA: boolean;
  setRequires2FA: (value: boolean) => void;
  signup: (email: string, password: string, phone: string, fullName: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [activeProfile, setActiveProfile] = useState<UserProfile | null>(null);
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [requires2FA, setRequires2FA] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loginInProgress, setLoginInProgress] = useState(false);
  const [signupInProgress, setSignupInProgress] = useState(false);
  const [isFetchingData, setIsFetchingData] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  // AJOUT: État pour gérer les déconnexions
  const [logoutInProgress, setLogoutInProgress] = useState(false);
  const router = useRouter();

  // Gérer les erreurs UI
  useEffect(() => {
    if (error) {
      toast.error(error);
      setError(null);
    }
  }, [error]);

  // Initialisation : vérifier la session
  useEffect(() => {
    const initializeAuth = async () => {
      console.log('🔧 [AUTH] Initialisation du contexte auth...');
      await checkSession();
    };

    initializeAuth();
    
    // Écouter les changements d'auth - MODIFIÉ POUR ÉVITER LES DOUBLES TOASTS
    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event: string, session: any) => {
        console.log('🔐 [AUTH] Événement auth:', event);
        
        if (event === 'SIGNED_IN' && session && !signupInProgress) {
          console.log('✅ [AUTH] Connexion auto-détectée:', session.user.id);
          await fetchUserDataSafe(session.user.id);
        } else if (event === 'SIGNED_OUT') {
          console.log('🚪 [AUTH] Déconnexion détectée');
          // NE PAS appeler handleSignOut ici si c'est une déconnexion manuelle
          // Seulement pour les déconnexions automatiques
          if (!logoutInProgress) {
            handleAutoSignOut();
          }
        } else if (event === 'TOKEN_REFRESHED') {
          console.log('🔄 [AUTH] Token rafraîchi');
        }
      }
    );

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [signupInProgress, logoutInProgress]); // AJOUT: logoutInProgress dans les dépendances

  // Fonction de déconnexion automatique (sans toast)
  const handleAutoSignOut = () => {
    setUser(null);
    setActiveProfile(null);
    setProfiles([]);
    localStorage.removeItem('futacash_active_profile');
    
    router.push('/auth/login');
  };

  // Fonction de déconnexion centrale (avec toast)
  const handleSignOut = () => {
    setUser(null);
    setActiveProfile(null);
    setProfiles([]);
    localStorage.removeItem('futacash_active_profile');
    
    if (!loginInProgress && !signupInProgress) {
      toast.success('Déconnexion réussie');
    }
    
    router.push('/auth/login');
  };

  async function checkSession() {
    try {
      setIsLoading(true);
      console.log('🔍 [AUTH] Vérification de la session...');
      
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError) {
        console.error('❌ [AUTH] Erreur session:', sessionError);
        return;
      }
      
      if (session?.user) {
        console.log('✅ [AUTH] Session valide trouvée:', session.user.id);
        await fetchUserDataSafe(session.user.id);
      } else {
        console.log('ℹ️ [AUTH] Aucune session valide');
        setUser(null);
        setActiveProfile(null);
        setProfiles([]);
        setIsLoading(false);
      }
    } catch (error: any) {
      console.error('❌ [AUTH] Erreur vérification session:', error);
    } finally {
      setIsLoading(false);
    }
  }

  // Fonction de récupération des données avec fallback robuste
  async function fetchUserDataSafe(userId: string) {
    if (isFetchingData) {
      console.log('⏳ [AUTH] fetchUserDataSafe déjà en cours');
      return;
    }
    
    setIsFetchingData(true);
    const MAX_RETRIES = 3;
    
    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        console.log(`📥 [AUTH] Tentative ${attempt}/${MAX_RETRIES} pour user: ${userId}`);
        
        // 1. Récupérer l'utilisateur
        let userData: AuthUser | null = null;
        try {
          const { data, error: userError } = await supabase
            .from('users')
            .select('*')
            .eq('id', userId)
            .single();
          
          if (userError) {
            console.warn(`⚠️ [AUTH] Erreur DB user (tentative ${attempt}):`, userError.message);
            
            if (attempt < MAX_RETRIES) {
              await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
              continue;
            }
            
            // Fallback aux données de session
            const { data: session } = await supabase.auth.getSession();
            if (session?.user) {
              userData = {
                id: userId,
                email: session.user.email || '',
                phone: session.user.user_metadata?.phone || '',
                full_name: session.user.user_metadata?.full_name || 'Utilisateur',
                kyc_status: 'pending',
                kyc_level: 0,
                is_fallback: true,
              };
              setUser(userData);
              console.log('🔄 [AUTH] Utilisation données session (fallback)');
            }
          } else if (data) {
            userData = data;
            setUser(userData);
            console.log(`✅ [AUTH] Données user chargées (tentative ${attempt})`);
          }
        } catch (userFetchError: any) {
          console.warn(`⚠️ [AUTH] Échec récupération user (tentative ${attempt}):`, userFetchError.message);
          if (attempt < MAX_RETRIES) {
            await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
            continue;
          }
        }

        // 2. Récupérer les profils
        let profilesData: UserProfile[] = [];
        try {
          const { data, error: profilesError } = await supabase
            .from('profiles')
            .select('id, user_id, type, is_active, metadata, limits, created_at')
            .eq('user_id', userId)
            .eq('is_active', true);

          if (!profilesError && data) {
            profilesData = data;
            console.log(`✅ [AUTH] Profils chargés: ${profilesData.length} (tentative ${attempt})`);
            
            if (userData) {
              const enrichedProfiles = profilesData.map(profile => ({
                ...profile,
                user: {
                  email: userData!.email,
                  phone: userData!.phone,
                  full_name: userData!.full_name,
                  kyc_status: userData!.kyc_status,
                  kyc_level: userData!.kyc_level,
                }
              }));
              setProfiles(enrichedProfiles);
            } else {
              setProfiles(profilesData);
            }
          } else if (profilesError) {
            console.warn(`⚠️ [AUTH] Erreur profils (tentative ${attempt}):`, profilesError.message);
          }
        } catch (profilesFetchError: any) {
          console.warn(`⚠️ [AUTH] Échec récupération profils (tentative ${attempt}):`, profilesFetchError.message);
        }

        // 3. Définir le profil actif
        if (profilesData.length > 0) {
          const savedProfileId = localStorage.getItem('futacash_active_profile');
          let active = profilesData[0];

          if (savedProfileId) {
            const savedProfile = profilesData.find(p => p.id === savedProfileId);
            if (savedProfile) active = savedProfile;
          }

          try {
            await setActiveProfileWithWallet(active);
          } catch (walletError: any) {
            console.warn('⚠️ [AUTH] Échec wallet, profil sans wallet:', walletError.message);
            setActiveProfile(active);
          }
        } else {
          console.warn('⚠️ [AUTH] Aucun profil trouvé pour l\'utilisateur');
        }

        console.log('🎯 [AUTH] Récupération données terminée');
        setRetryCount(0);
        return;
        
      } catch (error: any) {
        console.error(`💥 [AUTH] Erreur critique (tentative ${attempt}):`, error);
        
        if (attempt === MAX_RETRIES) {
          console.warn('🔄 [AUTH] Mode dégradé activé');
          setRetryCount(prev => prev + 1);
          
          if (retryCount >= 2) {
            console.error('🚨 [AUTH] Trop d\'erreurs');
            await supabase.auth.signOut();
            return;
          }
          
          const { data: session } = await supabase.auth.getSession();
          if (session?.user) {
            const fallbackUser = {
              id: userId,
              email: session.user.email || 'utilisateur@futacash.com',
              phone: '',
              full_name: 'Utilisateur FutaCash',
              kyc_status: 'pending' as const,
              kyc_level: 0,
              is_fallback: true,
            };
            setUser(fallbackUser);
          }
        }
      }
    }
    setIsFetchingData(false);
  }

  async function setActiveProfileWithWallet(profile: UserProfile) {
    try {
      const { data: walletData } = await supabase
        .from('wallets')
        .select('*')
        .eq('profile_id', profile.id)
        .single()
        .catch(() => {
          console.log('ℹ️ [AUTH] Wallet non trouvé pour le profil');
          return { data: null };
        });

      const enrichedProfile = {
        ...profile,
        wallet: walletData || undefined,
      };

      setActiveProfile(enrichedProfile);
      localStorage.setItem('futacash_active_profile', profile.id);

      return enrichedProfile;
      
    } catch (error: any) {
      console.error('❌ [AUTH] Erreur activation profil:', error);
      const fallbackProfile = { ...profile, wallet: undefined };
      setActiveProfile(fallbackProfile);
      localStorage.setItem('futacash_active_profile', profile.id);
      return fallbackProfile;
    }
  }

  async function login(email: string, password: string) {
    setLoginInProgress(true);
    try {
      setIsLoading(true);
      console.log('🔐 [AUTH] Tentative connexion pour:', email);
      
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        console.error('❌ [AUTH] Erreur connexion:', error.message);
        toast.error(`Erreur: ${error.message}`);
        throw error;
      }

      console.log('✅ [AUTH] Connexion réussie:', data.user?.id);
      
      toast.success('Connexion réussie!');
      
      // Attendre que les données utilisateur soient chargées AVANT de rediriger
      if (data.user) {
        await fetchUserDataSafe(data.user.id);
      }

      // Redirection après un délai raisonnable
      setTimeout(() => {
        console.log('📍 [AUTH] Redirection vers dashboard');
        router.push('/dashboard');
        router.refresh(); // Forcer le rafraîchissement du router
      }, 500);
      
      return data.session;
      
    } catch (error: any) {
      console.error('❌ [AUTH] Échec connexion:', error);
      throw error;
    } finally {
      setIsLoading(false);
      setTimeout(() => setLoginInProgress(false), 1000);
    }
  }

  // FONCTION SIGNUP - SIMPLIFIÉE
  async function signup(email: string, password: string, phone: string, fullName: string) {
    setSignupInProgress(true);
    try {
      setIsLoading(true);
      console.log('📝 [AUTH] Tentative inscription pour:', email);
      
      // 1. Inscription avec Supabase Auth - SANS emailRedirectTo
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            phone: phone,
            full_name: fullName,
          },
          // IMPORTANT: emailRedirectTo à null pour éviter les emails
          emailRedirectTo: null
        },
      });

      if (authError) {
        console.error('❌ [AUTH] Erreur inscription:', authError.message);
        toast.error(`Erreur d'inscription: ${authError.message}`);
        throw authError;
      }

      if (!authData.user) {
        throw new Error('Aucun utilisateur créé');
      }

      console.log('✅ [AUTH] Inscription Auth réussie:', authData.user.id);
      
      // 2. Connexion automatique après inscription
      console.log('🔐 [AUTH] Connexion auto après inscription...');
      const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (loginError) {
        console.error('❌ [AUTH] Erreur connexion après inscription:', loginError);
        // L'utilisateur peut se connecter manuellement plus tard
        toast.success('Compte créé! Veuillez vous connecter.');
        router.push('/auth/login');
        return;
      }

      console.log('✅ [AUTH] Connexion auto réussie');

      // 3. Créer l'utilisateur dans la table users
      try {
        const { error: userError } = await supabase
          .from('users')
          .insert({
            id: loginData.user.id,
            email: email,
            phone: phone,
            full_name: fullName,
            kyc_status: 'pending',
            kyc_level: 0,
            risk_score: 0,
            is_blocked: false,
            failed_login_attempts: 0,
            created_by: 'signup',
            nationality: 'SN',
          });

        if (userError) {
          console.warn('⚠️ [AUTH] Erreur création user table:', userError.message);
        } else {
          console.log('✅ [AUTH] Utilisateur créé dans table users');
        }
      } catch (userTableError: any) {
        console.warn('⚠️ [AUTH] Erreur table users:', userTableError.message);
      }

      // 4. Attendre un peu pour laisser les triggers s'exécuter
      await new Promise(resolve => setTimeout(resolve, 500));

      // 5. Charger les données utilisateur
      await fetchUserDataSafe(loginData.user.id);

      toast.success('Inscription réussie! Redirection...');
      
      // 6. Redirection
      setTimeout(() => {
        console.log('📍 [AUTH] Redirection vers dashboard après inscription');
        router.push('/dashboard');
      }, 1000);
      
    } catch (error: any) {
      console.error('❌ [AUTH] Échec inscription complète:', error);
      toast.error('Échec de l\'inscription');
      throw error;
    } finally {
      setIsLoading(false);
      setTimeout(() => setSignupInProgress(false), 2000);
    }
  }

  // FONCTION LOGOUT MODIFIÉE POUR ÉVITER LES DOUBLES TOASTS
  async function logout() {
    setLogoutInProgress(true); // MARQUER QUE LA DÉCONNEXION EST EN COURS
    try {
      console.log('🚪 [AUTH] Déconnexion manuelle...');
      await supabase.auth.signOut();
      
      // Utiliser handleSignOut (avec toast) pour la déconnexion manuelle
      handleSignOut();
      
    } catch (error: any) {
      console.error('❌ [AUTH] Erreur déconnexion:', error);
      toast.error('Erreur lors de la déconnexion');
    } finally {
      setTimeout(() => setLogoutInProgress(false), 1000);
    }
  }

  async function switchProfile(profileId: string) {
    const profile = profiles.find(p => p.id === profileId);
    if (!profile) {
      toast.error('Profil non trouvé');
      return;
    }

    if (profile.type === 'merchant' && requires2FA) {
      toast.info('Veuillez valider le 2FA pour accéder au profil marchand');
      return;
    }

    try {
      await setActiveProfileWithWallet(profile);
      toast.success(`Profil ${profile.type} activé`);
    } catch (error: any) {
      toast.error('Erreur lors du changement de profil');
    }
  }

  async function refreshUser() {
    if (user) {
      await fetchUserDataSafe(user.id);
    }
  }

  const value: AuthContextType = {
    user,
    activeProfile,
    profiles,
    isLoading,
    isAuthenticated: !!user,
    switchProfile,
    login,
    logout,
    refreshUser,
    requires2FA,
    setRequires2FA,
    signup,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}