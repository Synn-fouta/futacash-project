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
  Store, 
  TrendingUp, 
  Users, 
  CreditCard,
  BarChart3,
  Shield,
  AlertTriangle,
  Clock,
  CheckCircle,
  Download,
  Filter,
  MoreVertical,
  QrCode,
  ArrowUpRight,
  Zap,
  Target,
  Wallet,
  Bell,
  Eye,
  EyeOff,
  Sparkles,
  BadgeCheck,
  PieChart,
  TrendingDown
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import Link from 'next/link';

interface MerchantTransaction {
  id: string;
  reference: string;
  amount: number;
  fees: number;
  status: string;
  sender_profile_id: string;
  created_at: string;
  sender_name: string;
}

interface MerchantStats {
  totalTransactions: number;
  totalVolume: number;
  totalFees: number;
  pendingTransactions: number;
  todayVolume: number;
  todayTransactions: number;
}

export default function MerchantDashboardPage() {
  const { user, activeProfile } = useAuth();
  const [transactions, setTransactions] = useState<MerchantTransaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showBalance, setShowBalance] = useState(false);
  const [stats, setStats] = useState<MerchantStats>({
    totalTransactions: 0,
    totalVolume: 0,
    totalFees: 0,
    pendingTransactions: 0,
    todayVolume: 0,
    todayTransactions: 0,
  });

  useEffect(() => {
    if (activeProfile?.type === 'merchant') {
      fetchMerchantData();
    }
  }, [activeProfile]);

  async function fetchMerchantData() {
    try {
      setIsLoading(true);
      
      // Récupérer les transactions du marchand
      const { data: transactionsData, error: transactionsError } = await supabase
        .from('transactions')
        .select(`
          *,
          sender:profiles!sender_profile_id(
            user:users(full_name)
          )
        `)
        .eq('receiver_profile_id', activeProfile?.id)
        .order('created_at', { ascending: false })
        .limit(8); // Réduit de 10 à 8 pour plus d'épuration

      if (transactionsError) throw transactionsError;

      const formattedTransactions = (transactionsData || []).map((tx: any) => ({
        id: tx.id,
        reference: tx.reference,
        amount: tx.amount,
        fees: tx.fees || 0,
        status: tx.status,
        sender_profile_id: tx.sender_profile_id,
        created_at: tx.created_at,
        sender_name: tx.sender?.user?.full_name || 'Client',
      }));

      setTransactions(formattedTransactions);

      // Calculer les statistiques
      const today = new Date().toISOString().split('T')[0];
      const { data: allTransactions, error: statsError } = await supabase
        .from('transactions')
        .select('amount, fees, status, created_at')
        .eq('receiver_profile_id', activeProfile?.id);

      if (statsError) throw statsError;

      const todayTransactions = allTransactions?.filter((tx: any) => tx.created_at.startsWith(today)) || [];
      
      const merchantStats = {
        totalTransactions: allTransactions?.length || 0,
        totalVolume: allTransactions?.reduce((sum: number, tx: any) => sum + tx.amount, 0) || 0,
        totalFees: allTransactions?.reduce((sum: number, tx: any) => sum + tx.fees, 0) || 0,
        pendingTransactions: allTransactions?.filter((tx: any) => tx.status === 'pending').length || 0,
        todayVolume: todayTransactions.reduce((sum: number, tx: any) => sum + tx.amount, 0),
        todayTransactions: todayTransactions.length,
      };

      setStats(merchantStats);
    } catch (error) {
      console.error('Error fetching merchant data:', error);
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-amber-100 text-amber-800';
      case 'requires_approval': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (!activeProfile || activeProfile.type !== 'merchant') {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Store className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h2 className="font-poppins text-2xl font-bold text-gray-700">Accès non autorisé</h2>
          <p className="text-gray-600 mt-2">
            Cette page est réservée aux comptes marchands.
          </p>
          <Button className="mt-4 bg-gradient-to-r from-futacash-blue to-blue-600" asChild>
            <Link href="/dashboard">
              Retour au dashboard client
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-futacash-gold mx-auto"></div>
          <p className="mt-4 text-gray-600">Chargement du tableau de bord marchand...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête marchand épuré */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-futacash-gold to-amber-500">
            <Store className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="font-poppins text-2xl font-bold text-gray-900">
              Dashboard Marchand
            </h1>
            <p className="text-gray-600 flex items-center gap-2">
              <BadgeCheck className="h-4 w-4 text-green-500" />
              Compte Professionnel • {user?.full_name}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="border-gray-200" asChild>
            <Link href="/dashboard/merchant/qr">
              <QrCode className="h-4 w-4 mr-2" />
              QR Code
            </Link>
          </Button>
          <Button size="sm" className="bg-gradient-to-r from-futacash-blue to-blue-600" asChild>
            <Link href="/dashboard/merchant/payout">
              <CreditCard className="h-4 w-4 mr-2" />
              Retrait
            </Link>
          </Button>
        </div>
      </div>

      {/* Section solde et limites */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Carte solde principale */}
        <Card className="lg:col-span-2 border border-gray-200 shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex justify-between items-start">
              <div>
                <CardTitle className="text-sm font-semibold text-gray-700">SOLDE DISPONIBLE</CardTitle>
                <div className="flex items-center gap-3 mt-2">
                  <h2 className="font-poppins text-3xl font-bold text-gray-900">
                    {showBalance 
                      ? formatCurrency(activeProfile?.wallet?.available_balance || 0)
                      : '•••••••• FCFA'
                    }
                  </h2>
                  <button
                    onClick={() => setShowBalance(!showBalance)}
                    className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors"
                  >
                    {showBalance ? (
                      <EyeOff className="h-4 w-4 text-gray-600" />
                    ) : (
                      <Eye className="h-4 w-4 text-gray-600" />
                    )}
                  </button>
                </div>
              </div>
              <div className="text-right">
                <div className="px-3 py-1 bg-futacash-gold/10 text-futacash-gold rounded-full text-xs font-semibold">
                  MARCHAND PRO
                </div>
                <p className="text-xs text-gray-500 mt-2">Limite quotidienne</p>
                <p className="text-sm font-semibold text-gray-900">
                  {formatCurrency(activeProfile?.limits?.daily_limit || 0)}
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between pt-3 border-t border-gray-100">
              <div className="text-center">
                <p className="text-xs text-gray-600">Aujourd'hui</p>
                <p className="font-semibold text-gray-900">{stats.todayTransactions}</p>
                <p className="text-xs text-gray-500">transactions</p>
              </div>
              <div className="h-8 w-px bg-gray-200"></div>
              <div className="text-center">
                <p className="text-xs text-gray-600">Volume du jour</p>
                <p className="font-semibold text-gray-900">{formatShortCurrency(stats.todayVolume)}</p>
                <p className="text-xs text-gray-500">FCFA</p>
              </div>
              <div className="h-8 w-px bg-gray-200"></div>
              <div className="text-center">
                <p className="text-xs text-gray-600">En attente</p>
                <p className="font-semibold text-amber-600">{stats.pendingTransactions}</p>
                <p className="text-xs text-gray-500">validations</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Carte sécurité */}
        <Card className="border border-gray-200 shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold text-gray-700">SÉCURITÉ</CardTitle>
              <Shield className="h-4 w-4 text-green-500" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-600">Protection 2FA</span>
                  <span className="font-semibold text-green-600">Active</span>
                </div>
                <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                  <div className="h-full bg-green-500 rounded-full w-full"></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-600">Validation double</span>
                  <span className="font-semibold text-blue-600">≥ 500k FCFA</span>
                </div>
                <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-500 rounded-full" style={{ width: '100%' }}></div>
                </div>
              </div>
              <Button variant="outline" size="sm" className="w-full border-gray-200 text-xs" asChild>
                <Link href="/dashboard/merchant/security">
                  <Shield className="h-3 w-3 mr-2" />
                  Paramètres de sécurité
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Statistiques rapides */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-sm font-semibold text-gray-700">Volume total</CardTitle>
            <div className="p-1.5 rounded-lg bg-blue-100 text-blue-600">
              <TrendingUp className="h-3.5 w-3.5" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="font-poppins text-xl font-bold text-gray-900">
              {formatShortCurrency(stats.totalVolume)}
            </div>
            <p className="text-xs text-gray-500 mt-1">{stats.totalTransactions} transactions</p>
          </CardContent>
        </Card>

        <Card className="border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-sm font-semibold text-gray-700">Frais gagnés</CardTitle>
            <div className="p-1.5 rounded-lg bg-green-100 text-green-600">
              <CreditCard className="h-3.5 w-3.5" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="font-poppins text-xl font-bold text-green-600">
              {formatShortCurrency(stats.totalFees)}
            </div>
            <p className="text-xs text-gray-500 mt-1">-30% sur les frais</p>
          </CardContent>
        </Card>

        <Card className="border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-sm font-semibold text-gray-700">Taux réussite</CardTitle>
            <div className="p-1.5 rounded-lg bg-emerald-100 text-emerald-600">
              <Target className="h-3.5 w-3.5" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="font-poppins text-xl font-bold text-gray-900">98.5%</div>
            <div className="flex items-center gap-1 mt-1">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-1 flex-1 bg-emerald-500/30 rounded-full"></div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-sm font-semibold text-gray-700">Panier moyen</CardTitle>
            <div className="p-1.5 rounded-lg bg-purple-100 text-purple-600">
              <PieChart className="h-3.5 w-3.5" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="font-poppins text-xl font-bold text-gray-900">
              {formatShortCurrency(stats.totalTransactions > 0 ? stats.totalVolume / stats.totalTransactions : 0)}
            </div>
            <p className="text-xs text-gray-500 mt-1">par transaction</p>
          </CardContent>
        </Card>
      </div>

      {/* Contenu principal avec onglets */}
      <Tabs defaultValue="transactions" className="space-y-4">
        <TabsList className="bg-gray-100 p-1 rounded-xl">
          <TabsTrigger 
            value="transactions"
            className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-lg px-4 py-2"
          >
            <CreditCard className="h-4 w-4 mr-2" />
            Transactions
          </TabsTrigger>
          <TabsTrigger 
            value="analytics"
            className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-lg px-4 py-2"
          >
            <BarChart3 className="h-4 w-4 mr-2" />
            Analytics
          </TabsTrigger>
          <TabsTrigger 
            value="referrals"
            className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-lg px-4 py-2"
          >
            <Users className="h-4 w-4 mr-2" />
            Parrainage
          </TabsTrigger>
        </TabsList>

        {/* Transactions récentes */}
        <TabsContent value="transactions" className="space-y-4">
          <Card className="border border-gray-200 shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle className="font-poppins font-semibold text-gray-900">Transactions récentes</CardTitle>
                  <CardDescription className="text-gray-600">
                    Derniers paiements reçus
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="border-gray-200">
                    <Filter className="h-3.5 w-3.5 mr-2" />
                    Filtrer
                  </Button>
                  <Button variant="outline" size="sm" className="border-gray-200" asChild>
                    <Link href="/dashboard/merchant/transactions">
                      Voir tout
                    </Link>
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {transactions.length === 0 ? (
                <div className="text-center py-8">
                  <div className="h-16 w-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <CreditCard className="h-8 w-8 text-gray-400" />
                  </div>
                  <p className="text-gray-600 font-medium">Aucune transaction</p>
                  <p className="text-sm text-gray-500 mt-1">
                    Partagez votre QR Code pour recevoir des paiements
                  </p>
                  <Button size="sm" className="mt-4 bg-gradient-to-r from-futacash-blue to-blue-600" asChild>
                    <Link href="/dashboard/merchant/qr">Générer QR Code</Link>
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {transactions.map((transaction) => (
                    <div
                      key={transaction.id}
                      className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-gray-100">
                          <CreditCard className="h-4 w-4 text-gray-600" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-gray-900 truncate">
                            {transaction.sender_name}
                          </p>
                          <div className="flex items-center gap-2">
                            <p className="text-sm text-gray-500 truncate">
                              Ref: {transaction.reference.substring(0, 10)}...
                            </p>
                            <span className="text-xs text-gray-400">
                              {new Date(transaction.created_at).toLocaleTimeString('fr-FR', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className="font-poppins font-bold text-green-600">
                            +{formatShortCurrency(transaction.amount)}
                          </p>
                          <p className="text-xs text-gray-500">
                            Frais: {formatShortCurrency(transaction.fees)}
                          </p>
                        </div>
                        <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${getStatusColor(transaction.status)}`}>
                          {transaction.status === 'completed' && <CheckCircle className="inline h-3 w-3 mr-1" />}
                          {transaction.status === 'pending' && <Clock className="inline h-3 w-3 mr-1" />}
                          {transaction.status.replace('_', ' ')}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Analytics simplifiés */}
        <TabsContent value="analytics" className="space-y-4">
          <Card className="border border-gray-200 shadow-sm">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600">
                  <BarChart3 className="h-5 w-5 text-white" />
                </div>
                <div>
                  <CardTitle className="font-poppins font-semibold text-gray-900">Analytics Marchand</CardTitle>
                  <CardDescription className="text-gray-600">
                    Performances et tendances
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-6 md:grid-cols-2">
                {/* Vue d'ensemble */}
                <div className="space-y-4">
                  <h3 className="font-semibold text-gray-900">Vue d'ensemble</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                      <span className="text-gray-700">Transactions totales</span>
                      <span className="font-semibold">{stats.totalTransactions}</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                      <span className="text-gray-700">Volume mensuel moyen</span>
                      <span className="font-semibold">{formatShortCurrency(stats.totalVolume / 12)}</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                      <span className="text-gray-700">Taux de croissance</span>
                      <span className="font-semibold text-green-600">+12.5%</span>
                    </div>
                  </div>
                </div>

                {/* Objectifs */}
                <div className="space-y-4">
                  <h3 className="font-semibold text-gray-900">Objectifs du mois</h3>
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-gray-600">Volume cible</span>
                        <span className="font-semibold">75%</span>
                      </div>
                      <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-blue-500 to-blue-600 rounded-full" style={{ width: '75%' }}></div>
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-gray-600">Nouveaux clients</span>
                        <span className="font-semibold">60%</span>
                      </div>
                      <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-green-500 to-green-600 rounded-full" style={{ width: '60%' }}></div>
                      </div>
                    </div>
                  </div>
                  
                  <Button variant="outline" className="w-full border-gray-200" asChild>
                    <Link href="/dashboard/merchant/analytics">
                      <Download className="h-4 w-4 mr-2" />
                      Exporter rapport
                    </Link>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Parrainage marchand */}
        <TabsContent value="referrals" className="space-y-4">
          <Card className="border border-gray-200 shadow-sm">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-gradient-to-br from-futacash-gold to-amber-500">
                  <Users className="h-5 w-5 text-white" />
                </div>
                <div>
                  <CardTitle className="font-poppins font-semibold text-gray-900">Parrainage Marchand</CardTitle>
                  <CardDescription className="text-gray-600">
                    Réseau professionnel exclusif
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-6 md:grid-cols-3">
                {/* Code marchand */}
                <Card className="md:col-span-2 border border-gray-200">
                  <CardContent className="pt-6">
                    <div className="space-y-4">
                      <div>
                        <h3 className="font-semibold text-gray-900 mb-2">Votre code marchand</h3>
                        <div className="bg-gradient-to-r from-gray-900 to-gray-800 p-4 rounded-lg text-center">
                          <div className="font-mono text-xl font-bold text-white tracking-wider">
                            M-{user?.id?.substring(0, 6).toUpperCase()}
                          </div>
                          <p className="text-sm text-gray-300 mt-2">
                            Partagez ce code avec d'autres marchands
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="p-3 bg-white border border-gray-200 rounded-lg">
                          <p className="text-sm font-semibold text-gray-900">Commission</p>
                          <p className="text-2xl font-bold text-futacash-gold">0.5%</p>
                          <p className="text-xs text-gray-500">sur le volume des filleuls</p>
                        </div>
                        <div className="p-3 bg-white border border-gray-200 rounded-lg">
                          <p className="text-sm font-semibold text-gray-900">Paiement</p>
                          <p className="text-lg font-bold text-gray-900">25 du mois</p>
                          <p className="text-xs text-gray-500">Seuil: 5000 FCFA</p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Avantages */}
                <Card className="border border-gray-200">
                  <CardContent className="pt-6">
                    <h3 className="font-semibold text-gray-900 mb-4">Avantages</h3>
                    <div className="space-y-3">
                      <div className="flex items-start gap-2">
                        <div className="p-1.5 rounded bg-blue-100 mt-0.5">
                          <Zap className="h-3.5 w-3.5 text-blue-600" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">Réseau exclusif</p>
                          <p className="text-xs text-gray-600">Marchands uniquement</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <div className="p-1.5 rounded bg-green-100 mt-0.5">
                          <Shield className="h-3.5 w-3.5 text-green-600" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">Validation double</p>
                          <p className="text-xs text-gray-600">Pour transactions importantes</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <div className="p-1.5 rounded bg-futacash-gold/10 mt-0.5">
                          <TrendingUp className="h-3.5 w-3.5 text-futacash-gold" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">Croissance réseau</p>
                          <p className="text-xs text-gray-600">Bonus à plusieurs niveaux</p>
                        </div>
                      </div>
                    </div>
                    <Button className="w-full mt-6 bg-gradient-to-r from-futacash-gold to-amber-500 hover:from-futacash-gold/90 hover:to-amber-500/90">
                      <Users className="h-4 w-4 mr-2" />
                      Inviter un marchand
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Section actions rapides */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border border-gray-200 shadow-sm">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 rounded-lg bg-blue-100 text-blue-600">
                <QrCode className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">QR Code</h3>
                <p className="text-sm text-gray-600">Paiements rapides</p>
              </div>
            </div>
            <Button variant="outline" className="w-full border-gray-200" asChild>
              <Link href="/dashboard/merchant/qr">
                Générer QR Code
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="border border-gray-200 shadow-sm">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 rounded-lg bg-green-100 text-green-600">
                <Wallet className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Retrait</h3>
                <p className="text-sm text-gray-600">Disponible immédiat</p>
              </div>
            </div>
            <Button variant="outline" className="w-full border-gray-200" asChild>
              <Link href="/dashboard/merchant/payout">
                Retirer des fonds
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="border border-gray-200 shadow-sm">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 rounded-lg bg-purple-100 text-purple-600">
                <Bell className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Support</h3>
                <p className="text-sm text-gray-600">Assistance 24/7</p>
              </div>
            </div>
            <Button variant="outline" className="w-full border-gray-200" asChild>
              <Link href="/dashboard/help">
                Contacter le support
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}