// Test manuel de session
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://esjpqxqzsbhfvcxrudrc.supabase.co';
const supabaseAnonKey = 'sb_publishable_YeDC61Q6x8CWWq_10ZCWrQ_L-HZPxu2';

const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  }
});

async function testAuth() {
  console.log('🧪 Test d\'authentification...');
  
  // 1. Connexion
  const { data, error } = await supabase.auth.signInWithPassword({
    email: 'test@example.com', // Remplacez par un email valide
    password: 'password123'
  });
  
  console.log('🔐 Résultat connexion:', {
    success: !error,
    user: data?.user?.id,
    session: !!data?.session,
    error: error?.message
  });
  
  // 2. Vérification session
  if (!error) {
    const { data: sessionData } = await supabase.auth.getSession();
    console.log('🔄 Session vérifiée:', {
      hasSession: !!sessionData.session,
      user: sessionData.session?.user?.id
    });
  }
}

testAuth().catch(console.error);