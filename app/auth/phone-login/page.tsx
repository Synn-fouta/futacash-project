'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Phone, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';

export default function PhoneLoginPage() {
  const [phone, setPhone] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Simuler une connexion par téléphone
      toast.info('Connexion par téléphone en développement');
      
      // Rediriger vers OTP
      setTimeout(() => {
        router.push('/auth/otp?phone=' + encodeURIComponent(phone));
      }, 1000);
      
    } catch (error) {
      toast.error('Erreur de connexion');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-gray-100 p-4">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="space-y-1">
          <Button
            variant="ghost"
            className="w-auto p-0 h-auto mb-4"
            onClick={() => router.back()}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Retour
          </Button>
          
          <div className="flex justify-center mb-4">
            <div className="bg-blue-600 text-white p-3 rounded-lg">
              <Phone className="h-8 w-8" />
            </div>
          </div>
          
          <CardTitle className="text-2xl font-bold text-center">
            Connexion par téléphone
          </CardTitle>
          <CardDescription className="text-center">
            Entrez votre numéro pour recevoir un code OTP
          </CardDescription>
        </CardHeader>
        
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="phone">Numéro de téléphone</Label>
              <div className="relative">
                <Phone className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  id="phone"
                  type="tel"
                  placeholder="771234567"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                  className="pl-10"
                  required
                />
              </div>
              <p className="text-xs text-gray-500">Format: 8-15 chiffres</p>
            </div>
            
            <Button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700"
              disabled={isLoading}
            >
              {isLoading ? 'Envoi du code...' : 'Recevoir le code OTP'}
            </Button>
          </CardContent>
        </form>
        
        <CardFooter className="flex flex-col space-y-4">
          <div className="text-center text-sm text-gray-600">
            Pas encore de compte?{' '}
            <Link href="/auth/signup" className="text-blue-600 font-medium hover:underline">
              S'inscrire
            </Link>
          </div>
          
          <div className="text-center text-sm text-gray-600">
            <Link href="/auth/login" className="text-blue-600 hover:underline">
              Connexion par email
            </Link>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}