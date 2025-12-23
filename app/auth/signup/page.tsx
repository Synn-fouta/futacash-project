'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { 
  Eye, 
  EyeOff, 
  User, 
  Mail, 
  Phone, 
  Lock, 
  Key,
  Check,
  X,
  AlertCircle
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase, supabaseAdmin, completeSignupProcess } from '@/lib/supabase'; // <-- CORRECTION ICI
import { pinService } from '@/lib/security';

// Interface pour le formulaire
interface FormData {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  pin: string;
  confirmPin: string;
  referralCode: string;
}

export default function SignupPage() {
  const [formData, setFormData] = useState<FormData>({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    pin: '',
    confirmPin: '',
    referralCode: ''
  });
  
  const [showPassword, setShowPassword] = useState(false);
  const [showPin, setShowPin] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [step, setStep] = useState(1); // 1: Informations, 2: Sécurité, 3: Validation
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  
  const router = useRouter();

  // DEBUG: Vérifier la configuration
  console.log('🔧 [SIGNUP DEBUG] Configuration:', {
    hasSupabaseUrl: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
    supabaseUrlPrefix: process.env.NEXT_PUBLIC_SUPABASE_URL?.substring(0, 30),
    nodeEnv: process.env.NODE_ENV,
    isClient: typeof window !== 'undefined'
  });

  // Validation Étape 1 : Informations personnelles
  const validateStep1 = (): boolean => {
    if (!formData.fullName.trim()) {
      toast.error('Le nom complet est requis');
      return false;
    }
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      toast.error('Adresse email invalide');
      return false;
    }
    
    // Validation téléphone simple : seulement vérifier qu'il y a des chiffres
    const phoneDigits = formData.phone.replace(/\D/g, '');
    if (phoneDigits.length < 8) {
      toast.error('Le numéro de téléphone doit contenir au moins 8 chiffres');
      return false;
    }
    
    return true;
  };

  // Validation Étape 2 : Sécurité
  const validateStep2 = (): boolean => {
    if (formData.password.length < 8) {
      toast.error('Le mot de passe doit contenir au moins 8 caractères');
      return false;
    }
    
    if (formData.password !== formData.confirmPassword) {
      toast.error('Les mots de passe ne correspondent pas');
      return false;
    }
    
    const pinRegex = /^\d{6}$/;
    if (!pinRegex.test(formData.pin)) {
      toast.error('Le PIN doit contenir exactement 6 chiffres');
      return false;
    }
    
    if (formData.pin !== formData.confirmPin) {
      toast.error('Les PIN ne correspondent pas');
      return false;
    }
    
    // Vérifier que le PIN n'est pas trop simple
    if (/^(\d)\1+$/.test(formData.pin) || formData.pin === '123456') {
      toast.error('Veuillez choisir un PIN plus sécurisé');
      return false;
    }
    
    return true;
  };

  // Validation Étape 3 : Conditions
  const validateStep3 = (): boolean => {
    if (!acceptedTerms) {
      toast.error('Vous devez accepter les conditions d\'utilisation');
      return false;
    }
    return true;
  };

  // Gestion des changements d'input
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    
    // Formater le numéro de téléphone (chiffres uniquement)
    if (name === 'phone') {
      const phoneDigits = value.replace(/\D/g, '');
      setFormData(prev => ({ ...prev, [name]: phoneDigits }));
      return;
    }
    
    // Limiter le PIN à 6 chiffres
    if (name === 'pin' || name === 'confirmPin') {
      const pinDigits = value.replace(/\D/g, '').slice(0, 6);
      setFormData(prev => ({ ...prev, [name]: pinDigits }));
      return;
    }
    
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // Navigation entre étapes
  const handleNextStep = () => {
    if (step === 1 && validateStep1()) {
      setStep(2);
    } else if (step === 2 && validateStep2()) {
      setStep(3);
    }
  };

  const handlePrevStep = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  // Soumission du formulaire
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateStep3()) {
      return;
    }
    
    setIsLoading(true);
    
    try {
      console.log('🚀 [SIGNUP] Début de l\'inscription pour:', formData.email);
      
      // 1. Création du compte Supabase Auth
      console.log('🔐 [SIGNUP] Étape 1: Création compte Auth');
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
        options: {
          data: {
            full_name: formData.fullName,
            phone: formData.phone,
          },
        },
      });
      
      console.log('📊 [SIGNUP] Auth résultat:', { 
        user: authData?.user?.id, 
        error: authError?.message 
      });
      
      if (authError) throw authError;
      if (!authData.user) throw new Error('Erreur lors de la création du compte');
      
      // 2. S'assurer que l'utilisateur existe dans public.users
      console.log('👤 [SIGNUP] Vérification/Création dans public.users');
      
      // D'abord vérifier s'il existe
      const { data: existingUser, error: checkError } = await supabase
        .from('users')
        .select('id')
        .eq('id', authData.user.id)
        .maybeSingle();
      
      console.log('📊 [SIGNUP] Vérification user:', { 
        exists: !!existingUser, 
        error: checkError?.message 
      });
      
      // Si n'existe pas, le créer avec TOUTES les colonnes nécessaires
      if (!existingUser) {
        console.log('🔄 [SIGNUP] Création user dans public.users');
        
        // WORKAROUND TEMPORAIRE: Créer via admin client
        const { error: userInsertError } = await supabaseAdmin
          .from('users')
          .insert({
            id: authData.user.id,
            email: authData.user.email!,
            phone: formData.phone || '',
            full_name: formData.fullName || 'User',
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
          });
          
        if (userInsertError) {
          console.error('❌ [SIGNUP] Échec création user:', userInsertError);
          throw new Error(`Échec création user: ${userInsertError.message}`);
        } else {
          console.log('✅ [SIGNUP] User créé dans public.users via admin');
        }
      } else {
        console.log('✅ [SIGNUP] User existe déjà dans public.users');
      }
      
      // Petite pause pour laisser le trigger s'exécuter si besoin
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // 3. Création du profil client via fonction SQL
      console.log('👥 [SIGNUP] Étape 3: Création profil via RPC');
      console.log('📤 [SIGNUP] Appel RPC avec:', { 
        user_id: authData.user.id,
        profile_type: 'client' 
      });
      
      const { data: profileData, error: profileError } = await supabase.rpc(
        'create_user_profile',
        {
          p_user_id: authData.user.id,
          p_profile_type: 'client'
        }
      );
      
      console.log('📊 [SIGNUP] RPC create_user_profile résultat:', { 
        profileData, 
        error: profileError?.message,
        errorDetails: profileError 
      });
      
      if (profileError) {
        console.error('❌ [SIGNUP] Erreur création profil:', profileError);
        throw new Error(`Échec de la création du profil client: ${profileError.message}`);
      }
      
      console.log('✅ [SIGNUP] Profil créé avec ID:', profileData);
      
      // 4. Création du wallet avec le PIN chiffré via fonction SQL
      console.log('💰 [SIGNUP] Étape 4: Création wallet');
      const pinHash = await pinService.hashPin(formData.pin);
      
      const { data: walletData, error: walletError } = await supabase.rpc(
        'create_user_wallet',
        {
          p_profile_id: profileData,
          p_encrypted_pin_hash: pinHash
        }
      );
      
      console.log('📊 [SIGNUP] RPC create_user_wallet résultat:', { 
        walletData, 
        error: walletError?.message 
      });
      
      if (walletError) {
        console.error('❌ [SIGNUP] Erreur création wallet:', walletError);
        throw new Error('Échec de la création du portefeuille');
      }
      
      // 5. Gestion du parrainage (optionnel)
      if (formData.referralCode.trim()) {
        console.log('🤝 [SIGNUP] Application code parrainage:', formData.referralCode);
        await handleReferral(formData.referralCode, profileData);
      }
      
      // 6. Log d'audit
      console.log('📝 [SIGNUP] Étape 6: Log d\'audit');
      const { error: auditError } = await supabase
        .from('audit_logs')
        .insert({
          profile_id: profileData,
          action: 'USER_SIGNUP',
          entity_type: 'user',
          entity_id: authData.user.id,
          ip_address: '0.0.0.0',
          user_agent: navigator.userAgent,
          severity: 'info',
        });
      
      console.log('📊 [SIGNUP] Audit log:', { error: auditError?.message });
      
      toast.success('Compte créé avec succès !');
      toast.info('Veuillez vérifier votre email pour confirmer votre compte');
      
      console.log('🎉 [SIGNUP] Inscription réussie pour:', formData.email);
      
      // Redirection après 2 secondes
      setTimeout(() => {
        router.push('/auth/login?registered=true');
      }, 2000);
      
    } catch (error: any) {
      console.error('💥 [SIGNUP] Erreur complète d\'inscription:', error);
      console.error('💥 [SIGNUP] Stack trace:', error.stack);
      
      // Messages d'erreur détaillés
      if (error.message?.includes('already registered')) {
        toast.error('Un compte avec cet email existe déjà');
      } else if (error.message?.includes('password')) {
        toast.error('Le mot de passe ne respecte pas les critères');
      } else if (error.message?.includes('RLS')) {
        toast.error('Erreur de permissions - Contactez le support');
      } else if (error.message?.includes('create_user_profile')) {
        toast.error('Erreur technique lors de la création du profil');
        console.error('🔧 [SIGNUP] Détails fonction SQL:', {
          fonctionExiste: 'Vérifier dans Supabase Dashboard',
          permissionsRLS: 'Vérifier politiques RLS',
          userId: error.userId
        });
      } else {
        toast.error(error.message || 'Une erreur est survenue lors de l\'inscription');
      }
      
    } finally {
      setIsLoading(false);
    }
  };

  // Gestion du parrainage
  const handleReferral = async (referralCode: string, newProfileId: string) => {
    try {
      // Nettoyage du code
      const cleanCode = referralCode.replace('FUTA-', '').replace('M-', '').trim();
      
      // Recherche du parrain
      const { data: referrerData, error: referrerError } = await supabase
        .from('profiles')
        .select('id, user_id')
        .eq('user_id', cleanCode)
        .single();
      
      if (referrerError || !referrerData) {
        console.warn('⚠️ [REFERRAL] Code de parrainage invalide:', referralCode);
        return;
      }
      
      // Vérification anti-boucle
      if (referrerData.id === newProfileId) {
        console.warn('⚠️ [REFERRAL] Auto-parrainage détecté');
        return;
      }
      
      // Création de la relation de parrainage
      const { error: referralError } = await supabase
        .from('referrals')
        .insert({
          referrer_profile_id: referrerData.id,
          referred_profile_id: newProfileId,
          network_type: 'client',
          status: 'active',
          bonus_paid: 0,
          bonus_pending: 0,
          total_volume: 0,
          is_circular: false,
        });
      
      if (referralError) throw referralError;
      
      toast.success('Code de parrainage appliqué avec succès !');
      
    } catch (error) {
      console.error('❌ [REFERRAL] Erreur de parrainage:', error);
      // Ne pas bloquer l'inscription
    }
  };

  // Calcul de la force du mot de passe
  const passwordStrength = {
    length: formData.password.length >= 8,
    uppercase: /[A-Z]/.test(formData.password),
    lowercase: /[a-z]/.test(formData.password),
    number: /[0-9]/.test(formData.password),
    special: /[^A-Za-z0-9]/.test(formData.password),
  };

  const passwordStrengthScore = Object.values(passwordStrength).filter(Boolean).length;

  // Rendu du composant
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-gray-100 p-4">
      <Card className="w-full max-w-2xl shadow-xl">
        <CardHeader className="space-y-1">
          <div className="flex justify-center mb-4">
            <div className="bg-blue-600 text-white p-3 rounded-lg">
              <Key className="h-8 w-8" />
            </div>
          </div>
          <CardTitle className="text-2xl font-bold text-center">
            Créer un compte FutaCash
          </CardTitle>
          <CardDescription className="text-center">
            Rejoignez la communauté des transferts sécurisés
          </CardDescription>
          
          {/* Indicateur de progression */}
          <div className="flex justify-center mt-4">
            <div className="flex items-center">
              {[1, 2, 3].map((stepNumber) => (
                <div key={stepNumber} className="flex items-center">
                  <div className={`h-8 w-8 rounded-full flex items-center justify-center ${
                    step === stepNumber 
                      ? 'bg-blue-600 text-white' 
                      : step > stepNumber 
                      ? 'bg-green-600 text-white' 
                      : 'bg-gray-200 text-gray-600'
                  }`}>
                    {step > stepNumber ? <Check className="h-4 w-4" /> : stepNumber}
                  </div>
                  {stepNumber < 3 && (
                    <div className={`h-1 w-8 ${
                      step > stepNumber ? 'bg-green-600' : 'bg-gray-200'
                    }`} />
                  )}
                </div>
              ))}
            </div>
          </div>
          
          <div className="text-center text-sm text-gray-600">
            {step === 1 && 'Informations personnelles'}
            {step === 2 && 'Sécurité du compte'}
            {step === 3 && 'Validation'}
          </div>
        </CardHeader>
        
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-6">
            
            {/* Étape 1: Informations personnelles */}
            {step === 1 && (
              <div className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="fullName">Nom complet</Label>
                    <div className="relative">
                      <User className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="fullName"
                        name="fullName"
                        placeholder="John Doe"
                        value={formData.fullName}
                        onChange={handleInputChange}
                        className="pl-10"
                        required
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="phone">Numéro de téléphone</Label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="phone"
                        name="phone"
                        type="tel"
                        placeholder="771234567"
                        value={formData.phone}
                        onChange={handleInputChange}
                        className="pl-10"
                        required
                      />
                    </div>
                    <p className="text-xs text-gray-500">Format: 8-15 chiffres</p>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="email">Adresse email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      placeholder="votre@email.com"
                      value={formData.email}
                      onChange={handleInputChange}
                      className="pl-10"
                      required
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="referralCode">
                    Code de parrainage <span className="text-gray-500">(Optionnel)</span>
                  </Label>
                  <Input
                    id="referralCode"
                    name="referralCode"
                    placeholder="FUTA-XXXXXXXX"
                    value={formData.referralCode}
                    onChange={handleInputChange}
                  />
                  <p className="text-xs text-gray-500">
                    Si un ami vous a parrainé, entrez son code
                  </p>
                </div>
              </div>
            )}
            
            {/* Étape 2: Sécurité */}
            {step === 2 && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="password">Mot de passe</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="••••••••"
                        value={formData.password}
                        onChange={handleInputChange}
                        className="pl-10 pr-10"
                        required
                      />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-3 text-gray-400 hover:text-gray-600"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  
                  {/* Indicateur de force */}
                  <div className="mt-2">
                    <div className="flex justify-between mb-1">
                      <span className="text-xs text-gray-600">Force du mot de passe</span>
                      <span className="text-xs font-medium">{passwordStrengthScore}/5</span>
                    </div>
                    <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div 
                        className={`h-full ${
                          passwordStrengthScore <= 2 ? 'bg-red-500' :
                          passwordStrengthScore <= 3 ? 'bg-yellow-500' :
                          passwordStrengthScore <= 4 ? 'bg-blue-500' : 'bg-green-500'
                        }`}
                        style={{ width: `${passwordStrengthScore * 20}%` }}
                      />
                    </div>
                    
                    <div className="grid grid-cols-2 gap-2 mt-3">
                      <div className="flex items-center gap-2">
                        {passwordStrength.length ? (
                          <Check className="h-3 w-3 text-green-500" />
                        ) : (
                          <X className="h-3 w-3 text-gray-400" />
                        )}
                        <span className="text-xs">8 caractères min</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {passwordStrength.uppercase ? (
                          <Check className="h-3 w-3 text-green-500" />
                        ) : (
                          <X className="h-3 w-3 text-gray-400" />
                        )}
                        <span className="text-xs">Majuscule</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {passwordStrength.lowercase ? (
                          <Check className="h-3 w-3 text-green-500" />
                        ) : (
                          <X className="h-3 w-3 text-gray-400" />
                        )}
                        <span className="text-xs">Minuscule</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {passwordStrength.number ? (
                          <Check className="h-3 w-3 text-green-500" />
                        ) : (
                          <X className="h-3 w-3 text-gray-400" />
                        )}
                        <span className="text-xs">Chiffre</span>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirmer le mot de passe</Label>
                  <Input
                    id="confirmPassword"
                    name="confirmPassword"
                    type="password"
                    placeholder="••••••••"
                    value={formData.confirmPassword}
                    onChange={handleInputChange}
                    required
                  />
                  {formData.password && formData.confirmPassword && (
                    <p className={`text-xs ${
                      formData.password === formData.confirmPassword 
                        ? 'text-green-600' 
                        : 'text-red-600'
                    }`}>
                      {formData.password === formData.confirmPassword 
                        ? '✓ Les mots de passe correspondent' 
                        : '✗ Les mots de passe ne correspondent pas'}
                    </p>
                  )}
                </div>
                
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="pin">PIN de sécurité (6 chiffres)</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="pin"
                        name="pin"
                        type={showPin ? 'text' : 'password'}
                        placeholder="000000"
                        value={formData.pin}
                        onChange={handleInputChange}
                        className="pl-10 pr-10 text-center tracking-widest"
                        maxLength={6}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPin(!showPin)}
                        className="absolute right-3 top-3 text-gray-400 hover:text-gray-600"
                      >
                        {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    <p className="text-xs text-gray-500">Pour valider vos transactions</p>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="confirmPin">Confirmer le PIN</Label>
                    <Input
                      id="confirmPin"
                      name="confirmPin"
                      type="password"
                      placeholder="000000"
                      value={formData.confirmPin}
                      onChange={handleInputChange}
                      className="text-center tracking-widest"
                      maxLength={6}
                      required
                    />
                    {formData.pin && formData.confirmPin && (
                      <p className={`text-xs ${
                        formData.pin === formData.confirmPin 
                          ? 'text-green-600' 
                          : 'text-red-600'
                      }`}>
                        {formData.pin === formData.confirmPin 
                          ? '✓ Les PIN correspondent' 
                          : '✗ Les PIN ne correspondent pas'}
                      </p>
                    )}
                  </div>
                </div>
                
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 text-yellow-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-yellow-800">
                        Important : Mémorisez votre PIN
                      </p>
                      <p className="text-xs text-yellow-700 mt-1">
                        Le PIN est requis pour toutes vos transactions. 
                        Il ne peut pas être récupéré, seulement réinitialisé après vérification d'identité.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
            
            {/* Étape 3: Validation */}
            {step === 3 && (
              <div className="space-y-4">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h3 className="font-semibold text-blue-800 mb-2">Récapitulatif</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Nom:</span>
                      <span className="font-medium">{formData.fullName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Téléphone:</span>
                      <span className="font-medium">{formData.phone}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Email:</span>
                      <span className="font-medium">{formData.email}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Code parrainage:</span>
                      <span className="font-medium">{formData.referralCode || 'Aucun'}</span>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-3">
                  <div className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium">Transferts sécurisés</p>
                      <p className="text-sm text-gray-600">Chiffrement AES-256 de toutes vos transactions</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium">Parrainage rémunérateur</p>
                      <p className="text-sm text-gray-600">Gagnez jusqu'à 500 FCFA par 100 000 FCFA d'activité de votre réseau</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium">Conformité KYC/AML</p>
                      <p className="text-sm text-gray-600">Plateforme certifiée et sécurisée</p>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="terms"
                      checked={acceptedTerms}
                      onCheckedChange={(checked) => setAcceptedTerms(checked as boolean)}
                    />
                    <Label htmlFor="terms" className="text-sm">
                      J'accepte les{' '}
                      <Link href="/terms" className="text-blue-600 hover:underline">Conditions d'utilisation</Link>{' '}
                      et la{' '}
                      <Link href="/privacy" className="text-blue-600 hover:underline">Politique de confidentialité</Link>
                    </Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Checkbox id="marketing" defaultChecked />
                    <Label htmlFor="marketing" className="text-sm">
                      J'accepte de recevoir des communications marketing (optionnel)
                    </Label>
                  </div>
                </div>
              </div>
            )}
            
            {/* Navigation entre étapes */}
            <div className="flex justify-between pt-4">
              {step > 1 ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handlePrevStep}
                  disabled={isLoading}
                >
                  Précédent
                </Button>
              ) : (
                <div></div>
              )}
              
              {step < 3 ? (
                <Button
                  type="button"
                  onClick={handleNextStep}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  Suivant
                </Button>
              ) : (
                <Button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700"
                  disabled={isLoading}
                >
                  {isLoading ? 'Création du compte...' : 'Créer mon compte'}
                </Button>
              )}
            </div>
          </CardContent>
        </form>
        
        <CardFooter className="flex flex-col space-y-4">
          <div className="text-center text-sm text-gray-600">
            Déjà un compte?{' '}
            <Link href="/auth/login" className="text-blue-600 font-medium hover:underline">
              Se connecter
            </Link>
          </div>
          
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
            <p className="text-xs text-gray-600 text-center">
              🔒 Vos données sont protégées par un chiffrement bancaire AES-256
              <br />
              <span className="text-gray-500">
                Conformité AML/KYC • Audit logs • Sécurité maximale
              </span>
            </p>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}