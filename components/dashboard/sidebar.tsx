'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Home, 
  ArrowLeftRight, 
  Users, 
  CreditCard, 
  Settings, 
  Shield, 
  BarChart3,
  HelpCircle,
  LogOut,
  Menu,
  X,
  Store,
  User,
  Bell,
  Wallet,
  History,
  ChevronRight,
  Sparkles,
  BadgeCheck,
  Zap
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { ProfileSwitcher } from '@/components/profile-switcher';

const clientNavItems = [
  { name: 'Tableau de bord', href: '/dashboard', icon: Home, badge: null },
  { name: 'Transfert', href: '/dashboard/transfer', icon: ArrowLeftRight, badge: 'express' },
  { name: 'Bénéficiaires', href: '/dashboard/beneficiaries', icon: Users, badge: null },
  { name: 'Portefeuille', href: '/dashboard/wallet', icon: Wallet, badge: null },
  { name: 'Historique', href: '/dashboard/transactions', icon: History, badge: null },
  { name: 'Parrainage', href: '/dashboard/referrals', icon: Users, badge: 'bonus' },
  { name: 'Sécurité', href: '/dashboard/security', icon: Shield, badge: '2FA' },
  { name: 'Paramètres', href: '/dashboard/settings', icon: Settings, badge: null },
];

const merchantNavItems = [
  { name: 'Dashboard', href: '/dashboard/merchant', icon: Store, badge: 'pro' },
  { name: 'Transactions', href: '/dashboard/merchant/transactions', icon: CreditCard, badge: null },
  { name: 'Analytics', href: '/dashboard/merchant/analytics', icon: BarChart3, badge: null },
  { name: 'QR Code', href: '/dashboard/merchant/qr', icon: CreditCard, badge: 'scan' },
  { name: 'Parrainage', href: '/dashboard/merchant/referrals', icon: Users, badge: 'réseau' },
  { name: 'Retrait', href: '/dashboard/merchant/payout', icon: CreditCard, badge: null },
  { name: 'Sécurité', href: '/dashboard/merchant/security', icon: Shield, badge: '2FA' },
  { name: 'Paramètres', href: '/dashboard/merchant/settings', icon: Settings, badge: null },
];

const adminNavItems = [
  { name: 'Dashboard Admin', href: '/admin', icon: Home, badge: 'admin' },
  { name: 'Utilisateurs', href: '/admin/users', icon: Users, badge: null },
  { name: 'Transactions', href: '/admin/transactions', icon: CreditCard, badge: null },
  { name: 'Marchands', href: '/admin/merchants', icon: Store, badge: null },
  { name: 'Monitoring', href: '/admin/monitoring', icon: BarChart3, badge: 'live' },
  { name: 'Audit Logs', href: '/admin/audit', icon: Shield, badge: null },
  { name: 'Configuration', href: '/admin/settings', icon: Settings, badge: null },
];

export function DashboardSidebar() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const { activeProfile, logout } = useAuth();

  const getNavItems = () => {
    if (!activeProfile) return clientNavItems;
    
    switch (activeProfile.type) {
      case 'merchant':
        return merchantNavItems;
      case 'admin':
        return adminNavItems;
      default:
        return clientNavItems;
    }
  };

  const navItems = getNavItems();

  const handleLogout = async () => {
    await logout();
  };

  const getProfileBadge = () => {
    if (!activeProfile) return null;
    
    switch (activeProfile.type) {
      case 'client':
        return { color: 'bg-blue-100 text-blue-800', label: 'Client' };
      case 'merchant':
        return { color: 'bg-futacash-gold/10 text-futacash-gold', label: 'Marchand Pro' };
      case 'admin':
        return { color: 'bg-red-100 text-red-800', label: 'Administrateur' };
      default:
        return { color: 'bg-gray-100 text-gray-800', label: 'Utilisateur' };
    }
  };

  const profileBadge = getProfileBadge();

  return (
    <>
      {/* Mobile header avec logo fixe */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-white border-b border-gray-100 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 bg-gradient-to-br from-futacash-blue to-futacash-blue/80 rounded-lg flex items-center justify-center shadow-sm">
            <span className="text-white font-poppins font-bold text-lg">FC</span>
          </div>
          <div>
            <h1 className="font-poppins font-bold text-lg bg-gradient-to-r from-futacash-blue to-futacash-blue/80 bg-clip-text text-transparent">
              FutaCash
            </h1>
            {profileBadge && (
              <span className={`text-xs px-2 py-0.5 rounded-full ${profileBadge.color} font-medium`}>
                {profileBadge.label}
              </span>
            )}
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <ProfileSwitcher />
          <Button
            variant="outline"
            size="icon"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="border-gray-200 hover:bg-gray-50"
          >
            {isMobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </Button>
        </div>
      </div>

      {/* Backdrop for mobile */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden backdrop-blur-sm"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed lg:static inset-y-0 left-0 z-40 w-64 bg-white border-r border-gray-100 transform lg:transform-none transition-transform duration-300 ease-in-out",
          "lg:flex lg:flex-col lg:h-screen",
          isMobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
          "pt-16 lg:pt-0" // Compensation pour le header mobile
        )}
      >
        <div className="flex flex-col h-full">
          {/* Logo Desktop */}
          <div className="hidden lg:flex p-6 border-b border-gray-100 items-center gap-3">
            <div className="h-11 w-11 bg-gradient-to-br from-futacash-blue to-futacash-blue/80 rounded-xl flex items-center justify-center shadow-sm">
              <span className="text-white font-poppins font-bold text-xl">FC</span>
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="font-poppins font-bold text-xl bg-gradient-to-r from-futacash-blue to-futacash-blue/80 bg-clip-text text-transparent">
                FutaCash
              </h1>
              <p className="text-xs text-gray-500 font-medium">
                FinTech Sécurisée
              </p>
            </div>
          </div>

          {/* Profile Switcher Desktop */}
          <div className="hidden lg:block px-6 py-4 border-b border-gray-100">
            <ProfileSwitcher />
          </div>

          {/* User profile summary - Desktop seulement */}
          <div className="hidden lg:block p-6 border-b border-gray-100">
            <div className="flex items-center gap-3">
              <div className="h-14 w-14 rounded-xl bg-gradient-to-br from-gray-50 to-white border border-gray-200 flex items-center justify-center shadow-sm">
                {activeProfile?.type === 'client' ? (
                  <User className="h-6 w-6 text-futacash-blue" />
                ) : activeProfile?.type === 'merchant' ? (
                  <Store className="h-6 w-6 text-futacash-gold" />
                ) : (
                  <Shield className="h-6 w-6 text-red-500" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-poppins font-semibold text-gray-900 truncate">
                  {activeProfile?.user?.full_name || 'Utilisateur'}
                </p>
                <p className="text-sm text-gray-500 truncate">
                  {activeProfile?.user?.email || ''}
                </p>
                <div className="flex items-center gap-2 mt-2">
                  <div className={`h-2 w-2 rounded-full ${
                    activeProfile?.user?.kyc_status === 'verified' ? 'bg-green-500' :
                    activeProfile?.user?.kyc_status === 'pending' ? 'bg-futacash-gold' :
                    'bg-red-500'
                  }`} />
                  <span className="text-xs font-medium capitalize">
                    {activeProfile?.user?.kyc_status === 'verified' ? '✅ Vérifié' :
                     activeProfile?.user?.kyc_status === 'pending' ? '🔄 En cours' :
                     '❌ Non vérifié'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto p-4 lg:p-6">
            <div className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
                
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={cn(
                      "group flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition-all duration-200 relative",
                      isActive
                        ? "bg-gradient-to-r from-futacash-blue/10 to-futacash-blue/5 border border-futacash-blue/20 text-futacash-blue font-semibold shadow-sm"
                        : "text-gray-700 hover:bg-gray-50 hover:text-gray-900 hover:shadow-sm border border-transparent"
                    )}
                  >
                    <div className={cn(
                      "p-2 rounded-lg transition-colors",
                      isActive 
                        ? "bg-futacash-blue text-white"
                        : "bg-gray-100 group-hover:bg-gray-200 text-gray-600"
                    )}>
                      <Icon className="h-4 w-4" />
                    </div>
                    
                    <span className="flex-1">{item.name}</span>
                    
                    {item.badge && (
                      <span className={cn(
                        "text-xs px-2 py-1 rounded-full font-medium",
                        item.badge === 'express' ? "bg-green-100 text-green-800" :
                        item.badge === 'bonus' ? "bg-futacash-gold/10 text-futacash-gold" :
                        item.badge === '2FA' ? "bg-blue-100 text-blue-800" :
                        item.badge === 'pro' ? "bg-futacash-gold/10 text-futacash-gold" :
                        item.badge === 'scan' ? "bg-purple-100 text-purple-800" :
                        item.badge === 'réseau' ? "bg-teal-100 text-teal-800" :
                        item.badge === 'admin' ? "bg-red-100 text-red-800" :
                        item.badge === 'live' ? "bg-emerald-100 text-emerald-800" :
                        "bg-gray-100 text-gray-800"
                      )}>
                        {item.badge}
                      </span>
                    )}
                    
                    {isActive && (
                      <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                        <ChevronRight className="h-4 w-4 text-futacash-blue" />
                      </div>
                    )}
                  </Link>
                );
              })}
            </div>

            {/* Divider avec effet premium */}
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-100"></div>
              </div>
              <div className="relative flex justify-center">
                <span className="px-3 bg-white text-xs text-gray-400 font-medium">
                  SERVICES
                </span>
              </div>
            </div>

            {/* Additional links */}
            <div className="space-y-1">
              <Link
                href="/dashboard/help"
                className="group flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors"
              >
                <div className="p-2 rounded-lg bg-gray-100 group-hover:bg-gray-200 text-gray-600">
                  <HelpCircle className="h-4 w-4" />
                </div>
                <span className="flex-1">Aide & Support</span>
              </Link>
              
              <Link
                href="/dashboard/notifications"
                className="group flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors relative"
              >
                <div className="p-2 rounded-lg bg-gray-100 group-hover:bg-gray-200 text-gray-600">
                  <Bell className="h-4 w-4" />
                </div>
                <span className="flex-1">Notifications</span>
                <span className="h-2 w-2 bg-futacash-gold rounded-full"></span>
              </Link>
            </div>

            {/* Encart sécurité premium */}
            <div className="mt-8 p-4 bg-gradient-to-br from-gray-900 to-gray-800 rounded-xl border border-gray-800 shadow-lg">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-1.5 bg-emerald-500/20 rounded-lg">
                  <Shield className="h-4 w-4 text-emerald-400" />
                </div>
                <span className="text-sm font-semibold text-white">Sécurité Max</span>
              </div>
              <p className="text-xs text-gray-300">
                Chiffrement AES-256 • 2FA Actif • Conformité RGPD
              </p>
              <div className="flex items-center gap-1 mt-2">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-1 flex-1 bg-emerald-500/30 rounded-full"></div>
                ))}
              </div>
            </div>
          </nav>

          {/* Footer */}
          <div className="p-4 lg:p-6 border-t border-gray-100">
            <Button
              variant="ghost"
              className="w-full justify-start text-gray-700 hover:text-red-600 hover:bg-red-50 group font-medium"
              onClick={handleLogout}
            >
              <div className="p-2 rounded-lg bg-gray-100 group-hover:bg-red-100 text-gray-600 group-hover:text-red-600">
                <LogOut className="h-4 w-4" />
              </div>
              <span className="flex-1 text-left">Déconnexion</span>
            </Button>
            
            {/* Version et statut */}
            <div className="mt-4 flex items-center justify-between text-xs text-gray-500">
              <span>FutaCash v2.0</span>
              <div className="flex items-center gap-1">
                <div className="h-1.5 w-1.5 bg-green-500 rounded-full animate-pulse"></div>
                <span>En ligne</span>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}