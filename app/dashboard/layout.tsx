import { AuthProvider } from '@/lib/auth-context';
import { DashboardSidebar } from '@/components/dashboard/sidebar';
import { ProfileSwitcher } from '@/components/profile-switcher';
import { Toaster } from 'sonner';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthProvider>
      <div className="min-h-screen bg-gray-50">
        <div className="flex h-screen">
          {/* Sidebar */}
          <DashboardSidebar />
          
          {/* Main content */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Header */}
            <header className="bg-white border-b border-gray-200 px-6 py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <h1 className="text-xl font-semibold text-gray-900">
                    FutaCash
                  </h1>
                  <div className="hidden md:block">
                    <div className="text-sm text-gray-600">
                      Tout simple, tout express
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-4">
                  {/* Notifications */}
                  <button className="relative p-2 text-gray-600 hover:text-gray-900">
                    <div className="h-5 w-5">
                      <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                      </svg>
                    </div>
                    <span className="absolute top-1 right-1 h-2 w-2 bg-red-500 rounded-full"></span>
                  </button>
                  
                  {/* Profile switcher */}
                  <ProfileSwitcher />
                </div>
              </div>
            </header>
            
            {/* Main content area */}
            <main className="flex-1 overflow-y-auto p-6">
              {children}
            </main>
            
            {/* Footer */}
            <footer className="bg-white border-t border-gray-200 px-6 py-4">
              <div className="flex flex-col md:flex-row justify-between items-center text-sm text-gray-600">
                <div className="mb-2 md:mb-0">
                  © {new Date().getFullYear()} FutaCash. Tous droits réservés.
                </div>
                <div className="flex gap-4">
                  <a href="/terms" className="hover:text-gray-900">
                    Conditions d'utilisation
                  </a>
                  <a href="/privacy" className="hover:text-gray-900">
                    Confidentialité
                  </a>
                  <a href="/security" className="hover:text-gray-900">
                    Sécurité
                  </a>
                  <a href="/support" className="hover:text-gray-900">
                    Support
                  </a>
                </div>
              </div>
            </footer>
          </div>
        </div>
        
        <Toaster 
          position="top-right"
          toastOptions={{
            className: 'bg-white text-gray-900 border border-gray-200',
          }}
        />
      </div>
    </AuthProvider>
  );
}