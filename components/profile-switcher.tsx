'use client';

import React, { useState } from 'react';
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  User, 
  Store, 
  Shield, 
  ChevronDown,
  Check,
  LogOut,
  Settings,
  CreditCard,
  History,
  Sparkles,
  BadgeCheck,
  Zap,
  ExternalLink,
  ArrowLeftRight  // AJOUT DE CET IMPORT MANQUANT
} from 'lucide-react';
import { useAuth, type ProfileType } from '@/lib/auth-context';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

export function ProfileSwitcher() {
  const { 
    activeProfile, 
    profiles, 
    switchProfile, 
    logout,
    user 
  } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  if (!activeProfile || !user) return null;

  const getProfileIcon = (type: ProfileType) => {
    switch (type) {
      case 'client': return <User className="h-4 w-4" />;
      case 'merchant': return <Store className="h-4 w-4" />;
      case 'admin': return <Shield className="h-4 w-4" />;
      default: return <User className="h-4 w-4" />;
    }
  };

  const getProfileColor = (type: ProfileType) => {
    switch (type) {
      case 'client': 
        return {
          bg: 'bg-gradient-to-br from-blue-500 to-blue-600',
          text: 'text-blue-600',
          light: 'bg-blue-100'
        };
      case 'merchant': 
        return {
          bg: 'bg-gradient-to-br from-futacash-gold to-amber-500',
          text: 'text-futacash-gold',
          light: 'bg-futacash-gold/10'
        };
      case 'admin': 
        return {
          bg: 'bg-gradient-to-br from-red-500 to-red-600',
          text: 'text-red-600',
          light: 'bg-red-100'
        };
      default: 
        return {
          bg: 'bg-gradient-to-br from-gray-500 to-gray-600',
          text: 'text-gray-600',
          light: 'bg-gray-100'
        };
    }
  };

  const handleSwitch = async (profileId: string) => {
    if (profileId === activeProfile.id) return;
    
    setIsLoading(true);
    try {
      await switchProfile(profileId);
      toast.success('Profil changé avec succès', {
        icon: <Sparkles className="h-4 w-4" />,
      });
      
      // Rediriger vers le dashboard approprié
      const newProfile = profiles.find(p => p.id === profileId);
      if (newProfile) {
        if (newProfile.type === 'merchant') {
          router.push('/dashboard/merchant');
        } else {
          router.push('/dashboard');
        }
      }
    } catch (error) {
      toast.error('Échec du changement de profil');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
  };

  const formatBalance = (balance?: number) => {
    if (!balance) return '0 FCFA';
    return `${balance.toLocaleString('fr-FR')} FCFA`;
  };

  const getProfileLabel = (type: ProfileType) => {
    switch (type) {
      case 'client': return { label: 'Client', desc: 'Transferts & Paiements' };
      case 'merchant': return { label: 'Marchand Pro', desc: 'Commerce & Transactions' };
      case 'admin': return { label: 'Administrateur', desc: 'Gestion & Supervision' };
      default: return { label: 'Utilisateur', desc: '' };
    }
  };

  const colors = getProfileColor(activeProfile.type);
  const currentLabel = getProfileLabel(activeProfile.type);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button 
          variant="ghost" 
          className="h-auto p-2 hover:bg-gray-100/50 rounded-xl transition-all duration-200 group"
          disabled={isLoading}
        >
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${colors.bg} text-white shadow-sm`}>
                {getProfileIcon(activeProfile.type)}
              </div>
              {user.kyc_status === 'verified' && (
                <div className="absolute -bottom-1 -right-1 h-4 w-4 bg-green-500 rounded-full border-2 border-white flex items-center justify-center">
                  <BadgeCheck className="h-2 w-2 text-white" />
                </div>
              )}
            </div>
            
            <div className="hidden md:block text-left">
              <div className="flex items-center gap-2">
                <span className="font-poppins font-semibold text-sm text-gray-900">
                  {currentLabel.label}
                </span>
                <span className={`text-xs px-2 py-0.5 rounded-full ${colors.light} ${colors.text} font-medium`}>
                  {user.kyc_level === 3 ? 'KYC 3' : 
                   user.kyc_level === 2 ? 'KYC 2' : 
                   user.kyc_level === 1 ? 'KYC 1' : 'N/A'}
                </span>
              </div>
              <div className="text-xs text-gray-500 flex items-center gap-1">
                <Zap className="h-3 w-3 text-futacash-gold" />
                {currentLabel.desc}
              </div>
            </div>
            
            <ChevronDown className="h-4 w-4 text-gray-500 group-hover:text-gray-700 transition-colors" />
          </div>
        </Button>
      </DropdownMenuTrigger>
      
      <DropdownMenuContent 
        align="end" 
        className="w-72 rounded-xl border border-gray-200 shadow-lg p-2"
      >
        <DropdownMenuLabel className="font-normal p-0">
          <div className="p-3 rounded-lg bg-gradient-to-r from-gray-50 to-white">
            <div className="flex items-center gap-3 mb-2">
              <div className={`h-12 w-12 rounded-xl flex items-center justify-center ${colors.bg} text-white`}>
                {getProfileIcon(activeProfile.type)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-poppins font-semibold text-gray-900 truncate">{user.full_name}</p>
                <p className="text-xs text-gray-500 truncate">{user.email}</p>
                <div className="flex items-center gap-2 mt-1">
                  <div className={`h-2 w-2 rounded-full ${
                    user.kyc_status === 'verified' ? 'bg-green-500' :
                    user.kyc_status === 'pending' ? 'bg-futacash-gold' :
                    'bg-red-500'
                  }`} />
                  <span className="text-xs font-medium">
                    {user.kyc_status === 'verified' ? 'Compte vérifié' : 'Vérification en attente'}
                  </span>
                </div>
              </div>
            </div>
            
            {/* Solde rapide */}
            <div className="mt-3 p-2 bg-white border border-gray-200 rounded-lg">
              <div className="flex justify-between items-center">
                <span className="text-xs font-medium text-gray-600">Solde disponible</span>
                <span className="text-xs font-medium text-futacash-gold">FCFA</span>
              </div>
              <div className="font-poppins font-bold text-lg text-gray-900 mt-1">
                {formatBalance(activeProfile.wallet?.available_balance)}
              </div>
            </div>
          </div>
        </DropdownMenuLabel>
        
        <DropdownMenuSeparator className="my-2" />
        
        {/* Section profils disponibles */}
        <div className="px-1 py-1">
          <p className="text-xs font-semibold text-gray-500 px-2 mb-2">CHANGER DE PROFIL</p>
          <div className="space-y-1">
            {profiles.map((profile) => {
              const profileColors = getProfileColor(profile.type);
              const profileLabel = getProfileLabel(profile.type);
              const isActive = profile.id === activeProfile.id;
              
              return (
                <button
                  key={profile.id}
                  onClick={() => handleSwitch(profile.id)}
                  className={`w-full flex items-center justify-between p-3 rounded-lg text-sm transition-all duration-200 ${
                    isActive 
                      ? 'bg-gradient-to-r from-blue-50 to-blue-50/50 border border-blue-200' 
                      : 'hover:bg-gray-50 hover:border hover:border-gray-200 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`h-9 w-9 rounded-lg flex items-center justify-center ${profileColors.bg} text-white`}>
                      {getProfileIcon(profile.type)}
                    </div>
                    <div className="text-left">
                      <div className="font-semibold text-gray-900 capitalize">
                        {profileLabel.label}
                      </div>
                      <div className="text-xs text-gray-500">
                        Limite: {((profile.limits?.daily_limit || 0) / 1000).toLocaleString()}k/jour
                      </div>
                    </div>
                  </div>
                  {isActive ? (
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 bg-blue-500 rounded-full animate-pulse"></div>
                      <Check className="h-4 w-4 text-blue-600" />
                    </div>
                  ) : (
                    <ExternalLink className="h-4 w-4 text-gray-400" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
        
        <DropdownMenuSeparator className="my-2" />
        
        {/* Actions rapides */}
        <div className="px-1 py-1">
          <p className="text-xs font-semibold text-gray-500 px-2 mb-2">ACTIONS RAPIDES</p>
          <div className="grid grid-cols-2 gap-1">
            <DropdownMenuItem 
              onClick={() => router.push('/dashboard/transfer')}
              className="flex flex-col items-center justify-center p-3 rounded-lg hover:bg-gray-50 cursor-pointer"
            >
              <div className="p-2 rounded-lg bg-blue-100 text-blue-600 mb-1">
                <ArrowLeftRight className="h-4 w-4" />
              </div>
              <span className="text-xs font-medium">Transfert</span>
            </DropdownMenuItem>
            
            <DropdownMenuItem 
              onClick={() => router.push('/dashboard/wallet')}
              className="flex flex-col items-center justify-center p-3 rounded-lg hover:bg-gray-50 cursor-pointer"
            >
              <div className="p-2 rounded-lg bg-green-100 text-green-600 mb-1">
                <CreditCard className="h-4 w-4" />
              </div>
              <span className="text-xs font-medium">Portefeuille</span>
            </DropdownMenuItem>
            
            <DropdownMenuItem 
              onClick={() => router.push('/dashboard/transactions')}
              className="flex flex-col items-center justify-center p-3 rounded-lg hover:bg-gray-50 cursor-pointer"
            >
              <div className="p-2 rounded-lg bg-purple-100 text-purple-600 mb-1">
                <History className="h-4 w-4" />
              </div>
              <span className="text-xs font-medium">Historique</span>
            </DropdownMenuItem>
            
            <DropdownMenuItem 
              onClick={() => router.push('/dashboard/settings')}
              className="flex flex-col items-center justify-center p-3 rounded-lg hover:bg-gray-50 cursor-pointer"
            >
              <div className="p-2 rounded-lg bg-gray-100 text-gray-600 mb-1">
                <Settings className="h-4 w-4" />
              </div>
              <span className="text-xs font-medium">Paramètres</span>
            </DropdownMenuItem>
          </div>
        </div>
        
        <DropdownMenuSeparator className="my-2" />
        
        <DropdownMenuItem 
          onClick={handleLogout}
          className="text-red-600 focus:text-red-600 hover:bg-red-50 rounded-lg p-3 cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-red-100 text-red-600">
              <LogOut className="h-4 w-4" />
            </div>
            <div className="flex-1">
              <span className="font-semibold">Déconnexion</span>
              <p className="text-xs text-red-500">Terminer la session</p>
            </div>
          </div>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}