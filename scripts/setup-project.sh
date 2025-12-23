#!/bin/bash

# Script d'installation FutaCash
echo "🚀 Installation de FutaCash..."

# Vérifier Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js n'est pas installé. Installez Node.js 18+ et réessayez."
    exit 1
fi

# Vérifier npm
if ! command -v npm &> /dev/null; then
    echo "❌ npm n'est pas installé."
    exit 1
fi

echo "✅ Node.js $(node -v) et npm $(npm -v) détectés"

# Installer les dépendances
echo "📦 Installation des dépendances..."
npm install

# Générer les clés de chiffrement
echo "🔑 Génération des clés de chiffrement..."
npm run generate-keys

# Créer la structure de dossiers
echo "📁 Création de la structure de dossiers..."
mkdir -p app/api/transactions
mkdir -p app/api/auth
mkdir -p app/api/referrals
mkdir -p app/api/admin
mkdir -p components/dashboard
mkdir -p components/security
mkdir -p lib/auth
mkdir -p lib/encryption
mkdir -p lib/validators
mkdir -p lib/database
mkdir -p scripts

echo "✅ Structure créée"

# Initialiser Supabase
echo "🗄️  Initialisation de Supabase..."
if ! command -v supabase &> /dev/null; then
    echo "📥 Installation de Supabase CLI..."
    npm install -g supabase
fi

echo "📋 Instructions pour Supabase:"
echo "1. Allez sur https://supabase.com et créez un projet"
echo "2. Exécutez le schéma SQL dans supabase/schema.sql"
echo "3. Configurez les politiques RLS"
echo "4. Mettez à jour .env.local avec vos clés Supabase"

# Lancer le projet
echo "🎉 Installation terminée !"
echo ""
echo "📝 Prochaines étapes:"
echo "1. Configurez Supabase avec le schéma SQL"
echo "2. Mettez à jour .env.local avec vos clés"
echo "3. Lancez le projet: npm run dev"
echo "4. Accédez à http://localhost:3000"
echo ""
echo "🔐 IMPORTANT: Conservez vos clés de chiffrement en sécurité !"