const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://esjpqxqzsbhfvcxrudrc.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVzanBxeHF6c2JoZnZjeHJ1ZHJjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjYyNTUxMzUsImV4cCI6MjA4MTgzMTEzNX0.hv6icp0OpeyYJ4wPPKoIq-icad2B1H1NiSMRaeyG9I';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testConnection() {
  console.log('🔍 Test de connexion Supabase...');
  
  // Test 1: Connexion basique
  try {
    const { data, error } = await supabase.from('users').select('count');
    
    if (error) {
      console.error('❌ Erreur Supabase:', error.message);
      console.error('Code erreur:', error.code);
      console.error('Détails:', error.details);
      console.error('Hint:', error.hint);
    } else {
      console.log('✅ Connexion réussie!');
      console.log('Données reçues:', data);
    }
  } catch (err) {
    console.error('❌ Exception:', err.message);
  }
  
  // Test 2: Vérifier l'authentification
  console.log('\n🔐 Test authentification...');
  try {
    const { data: authData, error: authError } = await supabase.auth.getSession();
    
    if (authError) {
      console.error('Erreur auth:', authError.message);
    } else {
      console.log('Session auth:', authData.session ? 'Session active' : 'Aucune session');
    }
  } catch (err) {
    console.error('Exception auth:', err.message);
  }
  
  // Test 3: Lister les tables
  console.log('\n📋 Test RPC (list tables)...');
  try {
    // Essaye d'appeler une fonction RPC si elle existe
    const { data: rpcData, error: rpcError } = await supabase.rpc('get_tables');
    
    if (rpcError) {
      console.log('RPC non disponible (normal):', rpcError.message);
    } else {
      console.log('Tables:', rpcData);
    }
  } catch (err) {
    console.log('RPC error (normal):', err.message);
  }
}

testConnection();