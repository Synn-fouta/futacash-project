'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Shield, Lock, FileText } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function TermsPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-gray-100 p-4">
      <div className="max-w-4xl mx-auto">
        <Button
          variant="ghost"
          className="mb-6"
          onClick={() => router.back()}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Retour
        </Button>
        
        <Card className="shadow-xl">
          <CardHeader>
            <div className="flex items-center justify-center mb-4">
              <div className="bg-blue-600 text-white p-3 rounded-lg">
                <FileText className="h-8 w-8" />
              </div>
            </div>
            
            <CardTitle className="text-3xl font-bold text-center">
              Conditions d'utilisation
            </CardTitle>
            <CardDescription className="text-center text-lg">
              FutaCash - Plateforme de transferts sécurisés
            </CardDescription>
          </CardHeader>
          
          <CardContent className="space-y-6">
            <div className="prose max-w-none">
              <div className="bg-blue-50 border-l-4 border-blue-500 p-4 mb-6">
                <p className="font-medium text-blue-800">
                  Dernière mise à jour : Décembre 2024
                </p>
              </div>
              
              <section className="mb-8">
                <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                  <Shield className="h-6 w-6" />
                  1. Acceptation des conditions
                </h2>
                <p className="mb-4">
                  En utilisant FutaCash, vous acceptez ces conditions d'utilisation. 
                  Ces conditions peuvent être modifiées à tout moment.
                </p>
              </section>
              
              <section className="mb-8">
                <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                  <Lock className="h-6 w-6" />
                  2. Sécurité et confidentialité
                </h2>
                <ul className="list-disc pl-5 space-y-2">
                  <li>Chiffrement AES-256 de toutes les données sensibles</li>
                  <li>Conformité AML/KYC (Anti-Money Laundering / Know Your Customer)</li>
                  <li>Protection des données personnelles conforme RGPD</li>
                  <li>Audit logs conservés pendant 5 ans</li>
                  <li>Validation multi-signatures pour transactions importantes</li>
                </ul>
              </section>
              
              <section className="mb-8">
                <h2 className="text-2xl font-bold mb-4">3. Services proposés</h2>
                <p className="mb-4">
                  FutaCash offre des services de transfert d'argent sécurisés avec :
                </p>
                <ul className="list-disc pl-5 space-y-2">
                  <li>Transferts transfrontaliers rapides</li>
                  <li>Double canal (clients directs et marchands)</li>
                  <li>Système de parrainage à double réseau</li>
                  <li>Bascule fluide entre profils client/marchand</li>
                  <li>Support 24/7 pour transactions</li>
                </ul>
              </section>
              
              <section className="mb-8">
                <h2 className="text-2xl font-bold mb-4">4. Limites de responsabilité</h2>
                <p className="mb-4">
                  FutaCash met en œuvre toutes les mesures de sécurité recommandées 
                  par les autorités financières, mais ne peut être tenu responsable de :
                </p>
                <ul className="list-disc pl-5 space-y-2">
                  <li>Utilisation frauduleuse de votre compte</li>
                  <li>Perte ou vol de vos identifiants</li>
                  <li>Problèmes techniques indépendants de notre volonté</li>
                  <li>Retards dus à la validation KYC/AML</li>
                </ul>
              </section>
              
              <section className="mb-8">
                <h2 className="text-2xl font-bold mb-4">5. Frais et commissions</h2>
                <p className="mb-4">
                  Les frais de transaction sont calculés de manière progressive :
                </p>
                <ul className="list-disc pl-5 space-y-2">
                  <li>1% jusqu'à 10 000 FCFA</li>
                  <li>0.75% jusqu'à 50 000 FCFA</li>
                  <li>0.5% jusqu'à 200 000 FCFA</li>
                  <li>0.25% jusqu'à 1 000 000 FCFA</li>
                  <li>0.1% au-delà de 1 000 000 FCFA</li>
                  <li>Frais minimum de 50 FCFA</li>
                </ul>
                <p className="mt-4 text-sm text-gray-600">
                  * Les marchands bénéficient d'une réduction de 30% sur les frais
                </p>
              </section>
              
              <section className="mb-8">
                <h2 className="text-2xl font-bold mb-4">6. Parrainage et bonus</h2>
                <p className="mb-4">
                  Le système de parrainage FutaCash fonctionne avec ces règles :
                </p>
                <ul className="list-disc pl-5 space-y-2">
                  <li>Double réseau séparé (clients ↔ clients / marchands ↔ marchands)</li>
                  <li>Bonus à deux temps : avance immédiate + complément mensuel</li>
                  <li>Interdiction d'auto-parrainage et de boucles circulaires</li>
                  <li>Aucune transaction directe entre parrain et filleul</li>
                  <li>Bonus calculé par batch sécurisé</li>
                </ul>
              </section>
              
              <section className="mb-8">
                <h2 className="text-2xl font-bold mb-4">7. Support et contact</h2>
                <p className="mb-4">
                  Pour toute question concernant ces conditions :
                </p>
                <ul className="list-none pl-0 space-y-2">
                  <li>📧 Email : support@futacash.com</li>
                  <li>📞 Téléphone : +221 33 800 00 00</li>
                  <li>🕒 Horaires : 24h/24, 7j/7</li>
                </ul>
              </section>
            </div>
            
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <p className="text-green-800 font-medium text-center">
                En utilisant FutaCash, vous contribuez à une finance plus inclusive et sécurisée.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}