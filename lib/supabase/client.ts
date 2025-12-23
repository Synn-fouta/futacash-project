'use client';

import { createBrowserClient } from '@supabase/ssr';

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false
      }
    }
  );
}

// Fonction utilitaire pour debugger (optionnelle)
export async function debugAuthSession() {
  try {
    const supabase = createClient();
    const { data, error } = await supabase.auth.getSession();
    
    console.log('🔍 [DEBUG] Session:', {
      hasSession: !!data.session,
      user: data.session?.user?.id,
      email: data.session?.user?.email,
      expiresAt: data.session?.expires_at,
      error: error?.message
    });
    
    return { data, error };
  } catch (error: any) {
    console.error('❌ [DEBUG] Erreur:', error);
    return { data: null, error };
  }
}