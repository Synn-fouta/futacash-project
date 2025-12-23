'use client';

import { useState, useEffect } from 'react';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  ArrowUpRight, 
  ArrowDownLeft, 
  Users, 
  TrendingUp,
  Clock,
  CheckCircle,
  XCircle,
  Plus,
  History,
  CreditCard,
  Gift,
  Shield,
  AlertCircle,
  Sparkles,
  Zap,
  Target,
  BarChart3,
  Wallet as WalletIcon,
  ShieldCheck,
  Bell,
  Eye,
  EyeOff,
  Download,
  Share2,
  Star
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import Link from 'next/link';

interface Transaction {
  id: string;
  reference: string;
  amount: number;
  fees: number;
  status: string;
  type: string;
  created_at: string;
  receiver_profile_id: string;
}

interface ReferralStats {
  totalReferrals: number;
  totalVolume: number;
  bonusPaid: number;
  bonusPending: number;
}

export default function DashboardPage() {
  const { user, activeProfile } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showBalance, setShowBalance] = useState(false);
  const [referralStats, setReferralStats] = useState<ReferralStats>({
    totalReferrals: 0,
    totalVolume: 0,
    bonusPaid: 0,
    bonusPending: 0,
  });

  useEffect(() => {
    if (activeProfile) {
      fetchDashboardData();
    }
  }, [activeProfile]);

  async function fetchDashboardData() {
    try {
      setIsLoading(true);
      
      // Récupérer les transactions récentes
      const { data: transactionsData, error: transactionsError } = await supabase
        .from('transactions')
        .select('*')
        .or(`sender_profile_id.eq.${activeProfile?.id},receiver_profile_id.eq.${activeProfile?.id}`)
        .order('created_at', { ascending: false })
        .limit(10);

      if (transactionsError) throw transactionsError;
      setTransactions(transactionsData || []);

      // Récupérer les stats de parrainage
      const { data: referralsData, error: referralsError } = await supabase
        .from('referrals')
        .select('total_volume, bonus_paid, bonus_pending')
        .eq('referrer_profile_id', activeProfile?.id)
        .eq('network_type', 'client');

      if (referralsError) throw referralsError;
      
      if (referralsData && referralsData.length > 0) {
        const totalReferrals = referralsData.length;
        const totalVolume = referralsData.reduce((sum: number, ref: any) => sum + (ref.total_volume || 0), 0);
        const bonusPaid = referralsData.reduce((sum: number, ref: any) => sum + (ref.bonus_paid || 0), 0);
        const bonusPending = referralsData.reduce((sum: number, ref: any) => sum + (ref.bonus_pending || 0), 0);
        
        setReferralStats({
          totalReferrals,
          totalVolume,
          bonusPaid,
          bonusPending,
        });
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      toast.error('Erreur lors du chargement des données');
    } finally {
      setIsLoading(false);
    }
  }

  const formatCurrency = (amount: number) => {
    return `${amount.toLocaleString('fr-FR')} FCFA`;
  };

  const formatShortCurrency = (amount: number) => {
    if (amount >= 1000000) {
      return `${(amount / 1000000).toFixed(1)}M`;
    }
    if (amount >= 1000) {
      return `${(amount / 1000).toFixed(0)}k`;
    }
    return amount.toString();
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'pending':
        return <Clock className="h-4 w-4 text-futacash-gold" />;
      case 'failed':
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getTransactionType = (transaction: Transaction) => {
    if (transaction.receiver_profile_id === activeProfile?.id) {
      return { type: 'credit', label: 'Reçu', icon: <ArrowDownLeft className="h-4 w-4 text-green-500" /> };
    }
    return { type: 'debit', label: 'Envoyé', icon: <ArrowUpRight className="h-4 w-4 text-red-500" /> };
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-futacash-blue mx-auto"></div>
          <p className="mt-4 text-gray-600">Chargement du tableau de bord...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête avec bienvenue et actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-futacash-blue to-blue-600 flex items-center justify-center">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="font-poppins text-3xl font-bold tracking-tight text-gray-900">
                Bonjour, <span className="bg-gradient-to-r from-futacash-blue to-blue-600 bg-clip-text text-transparent">{user?.full_name?.split(' ')[0] || 'Client'}</span>
              </h1>
              <p className="text-gray-600 flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-green-500" />
                Session sécurisée • {new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
              </p>
            </div>
          </div>
        </div>
        <div className="flex gap-3">
          <Button asChild className="bg-gradient-to-r from-futacash-blue to-blue-600 hover:from-futacash-blue/90 hover:to-blue-600/90 shadow-sm">
            <Link href="/dashboard/transfer">
              <ArrowUpRight className="mr-2 h-4 w-4" />
              Nouveau transfert
            </Link>
          </Button>
          <Button variant="outline" asChild className="border-gray-200 hover:bg-gray-50">
            <Link href="/dashboard/deposit">
              <Plus className="mr-2 h-4 w-4" />
              Déposer
            </Link>
          </Button>
        </div>
      </div>

      {/* Section solde principale avec effet premium */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-gray-900 to-gray-800 p-6 text-white shadow-xl">
        <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-futacash-blue/20 to-futacash-gold/10 rounded-full -translate-y-32 translate-x-32"></div>
        <div className="relative z-10">
          <div className="flex justify-between items-start mb-6">
            <div>
              <p className="text-sm text-gray-300 font-medium mb-1">SOLDE DISPONIBLE</p>
              <div className="flex items-center gap-3">
                <h2 className="font-poppins text-4xl font-bold">
                  {showBalance 
                    ? formatCurrency(activeProfile?.wallet?.available_balance || 0)
                    : '•••••••• FCFA'
                  }
                </h2>
                <button
                  onClick={() => setShowBalance(!showBalance)}
                  className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors"
                >
                  {showBalance ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              <p className="text-sm text-gray-300 mt-2">
                Limite journalière: <span className="font-semibold text-white">{formatCurrency(activeProfile?.limits?.daily_limit || 0)}</span>
              </p>
            </div>
            <div className="flex flex-col items-end">
              <div className="px-3 py-1 bg-futacash-gold/20 text-futacash-gold rounded-full text-xs font-semibold mb-3">
                {user?.kyc_level === 3 ? 'KYC NIVEAU 3' : 
                 user?.kyc_level === 2 ? 'KYC NIVEAU 2' : 
                 user?.kyc_level === 1 ? 'KYC NIVEAU 1' : 'EN ATTENTE'}
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" className="bg-white/10 border-white/20 text-white hover:bg-white/20">
                  <Download className="h-3 w-3 mr-2" />
                  Relevé
                </Button>
                <Button size="sm" variant="outline" className="bg-white/10 border-white/20 text-white hover:bg-white/20">
                  <Share2 className="h-3 w-3 mr-2" />
                  Partager
                </Button>
              </div>
            </div>
          </div>
          
          {/* Actions rapides */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
            <Link 
              href="/dashboard/transfer" 
              className="p-4 rounded-xl bg-white/10 hover:bg-white/20 transition-all duration-200 group border border-white/10"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600">
                  <ArrowUpRight className="h-5 w-5 text-white" />
                </div>
                <div>
                  <p className="font-semibold text-white">Transfert</p>
                  <p className="text-xs text-gray-300">Envoyer de l'argent</p>
                </div>
              </div>
            </Link>
            
            <Link 
              href="/dashboard/wallet" 
              className="p-4 rounded-xl bg-white/10 hover:bg-white/20 transition-all duration-200 group border border-white/10"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-gradient-to-br from-green-500 to-green-600">
                  <WalletIcon className="h-5 w-5 text-white" />
                </div>
                <div>
                  <p className="font-semibold text-white">Portefeuille</p>
                  <p className="text-xs text-gray-300">Gérer mes fonds</p>
                </div>
              </div>
            </Link>
            
            <Link 
              href="/dashboard/transactions" 
              className="p-4 rounded-xl bg-white/10 hover:bg-white/20 transition-all duration-200 group border border-white/10"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-gradient-to-br from-purple-500 to-purple-600">
                  <History className="h-5 w-5 text-white" />
                </div>
                <div>
                  <p className="font-semibold text-white">Historique</p>
                  <p className="text-xs text-gray-300">Voir mes transactions</p>
                </div>
              </div>
            </Link>
            
            <Link 
              href="/dashboard/referrals" 
              className="p-4 rounded-xl bg-white/10 hover:bg-white/20 transition-all duration-200 group border border-white/10"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-gradient-to-br from-futacash-gold to-amber-500">
                  <Gift className="h-5 w-5 text-white" />
                </div>
                <div>
                  <p className="font-semibold text-white">Parrainage</p>
                  <p className="text-xs text-gray-300">Gagner des bonus</p>
                </div>
              </div>
            </Link>
          </div>
        </div>
      </div>

      {/* Cartes de statistiques premium */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-sm font-semibold text-gray-700">Transactions aujourd'hui</CardTitle>
            <div className="p-2 rounded-lg bg-blue-100 text-blue-600">
              <TrendingUp className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="font-poppins text-2xl font-bold text-gray-900">{transactions.length}</div>
            <div className="flex items-center gap-2 mt-2">
              <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-blue-500 to-blue-600 rounded-full" 
                  style={{ width: `${Math.min((transactions.length / 20) * 100, 100)}%` }}
                ></div>
              </div>
              <span className="text-xs font-medium text-gray-600">
                {formatShortCurrency(
                  transactions
                    .filter((t: any) => t.status === 'completed')
                    .reduce((sum: number, t: any) => sum + t.amount, 0)
                )}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-sm font-semibold text-gray-700">Parrainage actif</CardTitle>
            <div className="p-2 rounded-lg bg-futacash-gold/10 text-futacash-gold">
              <Users className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="font-poppins text-2xl font-bold text-gray-900">{referralStats.totalReferrals}</div>
            <div className="flex items-center justify-between mt-2">
              <span className="text-xs text-gray-600">Bonus total:</span>
              <span className="text-xs font-semibold text-futacash-gold">
                {formatShortCurrency(referralStats.bonusPaid + referralStats.bonusPending)}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-sm font-semibold text-gray-700">Niveau sécurité</CardTitle>
            <div className="p-2 rounded-lg bg-green-100 text-green-600">
              <Shield className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="font-poppins text-2xl font-bold text-gray-900">
              {user?.kyc_level === 3 ? 'Max' : 
               user?.kyc_level === 2 ? 'Élevé' : 
               user?.kyc_level === 1 ? 'Moyen' : 'Basique'}
            </div>
            <div className="flex items-center gap-1 mt-2">
              {[1, 2, 3].map((level) => (
                <div 
                  key={level}
                  className={`h-2 flex-1 rounded-full ${
                    level <= (user?.kyc_level || 0) 
                      ? 'bg-gradient-to-r from-green-500 to-emerald-600' 
                      : 'bg-gray-200'
                  }`}
                ></div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-sm font-semibold text-gray-700">Performance</CardTitle>
            <div className="p-2 rounded-lg bg-purple-100 text-purple-600">
              <BarChart3 className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="font-poppins text-2xl font-bold text-gray-900">98%</div>
            <div className="flex items-center gap-2 mt-2">
              <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-purple-500 to-purple-600 rounded-full" 
                  style={{ width: '98%' }}
                ></div>
              </div>
              <span className="text-xs font-medium text-gray-600">Taux de réussite</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Onglets principaux avec style premium */}
      <Tabs defaultValue="transactions" className="space-y-4">
        <TabsList className="bg-gray-100 p-1 rounded-xl">
          <TabsTrigger 
            value="transactions"
            className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-lg px-4 py-2"
          >
            <History className="mr-2 h-4 w-4" />
            Transactions
          </TabsTrigger>
          <TabsTrigger 
            value="referrals"
            className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-lg px-4 py-2"
          >
            <Gift className="mr-2 h-4 w-4" />
            Parrainage
          </TabsTrigger>
          <TabsTrigger 
            value="security"
            className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-lg px-4 py-2"
          >
            <Shield className="mr-2 h-4 w-4" />
            Sécurité
          </TabsTrigger>
        </TabsList>

        {/* Transactions */}
        <TabsContent value="transactions" className="space-y-4">
          <Card className="border border-gray-200 shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle className="font-poppins font-semibold text-gray-900">Activité récente</CardTitle>
                  <CardDescription className="text-gray-600">
                    Vos 10 dernières transactions
                  </CardDescription>
                </div>
                <Button variant="outline" size="sm" className="border-gray-200" asChild>
                  <Link href="/dashboard/transactions">
                    Voir tout
                  </Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {transactions.length === 0 ? (
                <div className="text-center py-8">
                  <div className="h-16 w-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <History className="h-8 w-8 text-gray-400" />
                  </div>
                  <p className="text-gray-600 font-medium">Aucune transaction récente</p>
                  <p className="text-sm text-gray-500 mt-1">Commencez par effectuer un transfert</p>
                  <Button variant="outline" className="mt-4 border-gray-200" asChild>
                    <Link href="/dashboard/transfer">Faire un transfert</Link>
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {transactions.map((transaction) => {
                    const transactionType = getTransactionType(transaction);
                    const isCredit = transactionType.type === 'credit';
                    
                    return (
                      <div
                        key={transaction.id}
                        className="flex items-center justify-between p-4 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors group"
                      >
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-lg ${isCredit ? 'bg-green-100' : 'bg-red-100'}`}>
                            {transactionType.icon}
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900">
                              {transactionType.label} • <span className="font-mono text-sm">{transaction.reference.substring(0, 8)}...</span>
                            </p>
                            <p className="text-sm text-gray-500">
                              {new Date(transaction.created_at).toLocaleDateString('fr-FR', {
                                day: 'numeric',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className={`font-poppins font-bold ${isCredit ? 'text-green-600' : 'text-red-600'}`}>
                            {isCredit ? '+' : '-'}
                            {formatCurrency(transaction.amount)}
                          </p>
                          <div className="flex items-center gap-2 justify-end mt-1">
                            {getStatusIcon(transaction.status)}
                            <span className="text-sm font-medium capitalize text-gray-700">{transaction.status}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Parrainage */}
        <TabsContent value="referrals" className="space-y-4">
          <Card className="border border-gray-200 shadow-sm">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-gradient-to-br from-futacash-gold to-amber-500">
                  <Gift className="h-5 w-5 text-white" />
                </div>
                <div>
                  <CardTitle className="font-poppins font-semibold text-gray-900">Programme de parrainage</CardTitle>
                  <CardDescription className="text-gray-600">
                    Gagnez jusqu'à 500 FCFA pour chaque 100 000 FCFA d'activité
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-6 md:grid-cols-2">
                {/* Statistiques */}
                <div className="space-y-6">
                  <div className="p-5 bg-gradient-to-br from-gray-50 to-white border border-gray-200 rounded-xl">
                    <h3 className="font-semibold text-gray-900 mb-4">Votre réseau</h3>
                    <div className="space-y-4">
                      <div className="flex justify-between items-center p-3 bg-white border border-gray-200 rounded-lg">
                        <div className="flex items-center gap-3">
                          <Users className="h-5 w-5 text-futacash-gold" />
                          <div>
                            <p className="text-sm font-medium text-gray-600">Filleuls actifs</p>
                          </div>
                        </div>
                        <span className="font-poppins font-bold text-gray-900 text-lg">{referralStats.totalReferrals}</span>
                      </div>
                      
                      <div className="flex justify-between items-center p-3 bg-white border border-gray-200 rounded-lg">
                        <div className="flex items-center gap-3">
                          <TrendingUp className="h-5 w-5 text-blue-600" />
                          <div>
                            <p className="text-sm font-medium text-gray-600">Volume total</p>
                          </div>
                        </div>
                        <span className="font-poppins font-bold text-gray-900 text-lg">
                          {formatShortCurrency(referralStats.totalVolume)}
                        </span>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-3">
                        <div className="p-3 bg-white border border-green-200 rounded-lg">
                          <p className="text-xs text-gray-600">Bonus versés</p>
                          <p className="font-poppins font-bold text-green-600 text-lg">
                            {formatShortCurrency(referralStats.bonusPaid)}
                          </p>
                        </div>
                        <div className="p-3 bg-white border border-amber-200 rounded-lg">
                          <p className="text-xs text-gray-600">En attente</p>
                          <p className="font-poppins font-bold text-amber-600 text-lg">
                            {formatShortCurrency(referralStats.bonusPending)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Code de parrainage et avantages */}
                <div className="space-y-6">
                  <div className="p-5 bg-gradient-to-br from-gray-50 to-white border border-gray-200 rounded-xl">
                    <h3 className="font-semibold text-gray-900 mb-4">Votre code de parrainage</h3>
                    <div className="bg-gradient-to-r from-gray-900 to-gray-800 p-4 rounded-lg text-center mb-4">
                      <p className="text-sm text-gray-300 mb-2">Partagez ce code avec vos amis</p>
                      <div className="font-mono text-2xl font-bold text-white tracking-wider py-3 bg-white/10 rounded">
                        FUTA-{user?.id?.substring(0, 8).toUpperCase()}
                      </div>
                      <Button className="w-full mt-4 bg-gradient-to-r from-futacash-gold to-amber-500 hover:from-futacash-gold/90 hover:to-amber-500/90">
                        <Share2 className="mr-2 h-4 w-4" />
                        Partager le code
                      </Button>
                    </div>
                    
                    <div className="space-y-3">
                      <h4 className="font-semibold text-gray-900">Avantages du parrainage:</h4>
                      <div className="space-y-2">
                        <div className="flex items-start gap-3 p-3 bg-white border border-gray-200 rounded-lg">
                          <div className="p-1.5 bg-green-100 rounded">
                            <Star className="h-4 w-4 text-green-600" />
                          </div>
                          <div>
                            <p className="font-medium text-sm">Bonus immédiat</p>
                            <p className="text-xs text-gray-600">200 FCFA pour chaque 100k FCFA d'activité</p>
                          </div>
                        </div>
                        <div className="flex items-start gap-3 p-3 bg-white border border-gray-200 rounded-lg">
                          <div className="p-1.5 bg-blue-100 rounded">
                            <Zap className="h-4 w-4 text-blue-600" />
                          </div>
                          <div>
                            <p className="font-medium text-sm">Bonus supplémentaire</p>
                            <p className="text-xs text-gray-600">+500 FCFA si volume réseau &gt; 20M</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Règles importantes */}
              <div className="mt-6 bg-gradient-to-r from-blue-50 to-blue-50/50 border border-blue-200 rounded-xl p-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-blue-800">Règles importantes</p>
                    <ul className="text-sm text-blue-700 space-y-1 mt-1">
                      <li className="flex items-center gap-2">
                        <div className="h-1.5 w-1.5 bg-blue-600 rounded-full"></div>
                        <span>Aucune transaction directe avec vos filleuls</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <div className="h-1.5 w-1.5 bg-blue-600 rounded-full"></div>
                        <span>Pas d'auto-parrainage ou boucles autorisées</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <div className="h-1.5 w-1.5 bg-blue-600 rounded-full"></div>
                        <span>Les bonus sont versés mensuellement</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <div className="h-1.5 w-1.5 bg-blue-600 rounded-full"></div>
                        <span>Le parrainage est limité au réseau client uniquement</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Sécurité */}
        <TabsContent value="security" className="space-y-4">
          <Card className="border border-gray-200 shadow-sm">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-gradient-to-br from-green-500 to-emerald-600">
                  <Shield className="h-5 w-5 text-white" />
                </div>
                <div>
                  <CardTitle className="font-poppins font-semibold text-gray-900">Sécurité du compte</CardTitle>
                  <CardDescription className="text-gray-600">
                    Protégez votre compte avec nos outils de sécurité avancés
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4">
                {/* Score de sécurité */}
                <div className="p-4 bg-gradient-to-r from-gray-50 to-white border border-gray-200 rounded-xl">
                  <div className="flex justify-between items-center mb-3">
                    <div>
                      <p className="font-semibold text-gray-900">Score de sécurité</p>
                      <p className="text-sm text-gray-600">Basé sur vos paramètres actuels</p>
                    </div>
                    <div className="text-right">
                      <div className="font-poppins font-bold text-2xl text-green-600">85%</div>
                      <p className="text-xs text-gray-600">Excellent</p>
                    </div>
                  </div>
                  <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-green-500 to-emerald-600 rounded-full" style={{ width: '85%' }}></div>
                  </div>
                </div>

                {/* Options de sécurité */}
                <div className="grid gap-3">
                  <div className="flex items-center justify-between p-4 bg-white border border-gray-200 rounded-xl hover:border-blue-200 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-blue-100 text-blue-600">
                        <ShieldCheck className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">Authentification à deux facteurs</p>
                        <p className="text-sm text-gray-600">Ajoutez une couche de sécurité supplémentaire</p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm" className="border-gray-200" asChild>
                      <Link href="/dashboard/security/2fa">
                        {false ? 'Désactiver' : 'Activer'}
                      </Link>
                    </Button>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-white border border-gray-200 rounded-xl hover:border-blue-200 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-purple-100 text-purple-600">
                        <CreditCard className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">Changer le PIN</p>
                        <p className="text-sm text-gray-600">Mettez à jour votre code PIN de sécurité</p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm" className="border-gray-200" asChild>
                      <Link href="/dashboard/security/pin">
                        Modifier
                      </Link>
                    </Button>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-white border border-gray-200 rounded-xl hover:border-blue-200 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-amber-100 text-amber-600">
                        <Bell className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">Sessions actives</p>
                        <p className="text-sm text-gray-600">Gérez vos appareils connectés</p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm" className="border-gray-200" asChild>
                      <Link href="/dashboard/security/sessions">
                        Voir sessions
                      </Link>
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Alertes KYC */}
      {user?.kyc_level !== undefined && user.kyc_level < 2 && (
        <Card className="border border-amber-200 bg-gradient-to-r from-amber-50 to-amber-50/50 shadow-sm">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-amber-100 text-amber-600">
                <AlertCircle className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-amber-800">
                  Augmentez vos limites avec le KYC
                </p>
                <p className="text-sm text-amber-700 mt-1">
                  Votre niveau KYC actuel ({user?.kyc_level}) limite vos transactions.
                  Complétez la vérification pour augmenter vos limites jusqu'à 5M FCFA/mois.
                </p>
                <div className="flex gap-3 mt-3">
                  <Button size="sm" className="bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-600/90 hover:to-amber-500/90" asChild>
                    <Link href="/dashboard/kyc">
                      Compléter le KYC
                    </Link>
                  </Button>
                  <Button size="sm" variant="outline" className="border-amber-300 text-amber-700 hover:bg-amber-50">
                    En savoir plus
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}