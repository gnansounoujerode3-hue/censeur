#!/usr/bin/env bash
# Démarrage tout-en-un de LycéoSmart en mode développement (Linux / macOS).
# Lance le backend (API + base SQLite) et le frontend, puis ouvre le navigateur.
set -e

ROOT="$(cd "$(dirname "$0")" && pwd)"
echo "📂 Projet : $ROOT"

# --- Backend ---
cd "$ROOT/server"
if [ ! -d node_modules ]; then
  echo "📦 Installation des dépendances backend…"
  npm install
fi
[ -f .env ] || cp .env.example .env
if [ ! -f data.sqlite ]; then
  echo "🌱 Création de la base + données de démo…"
  npm run seed:all
fi
echo "🚀 Démarrage du backend (http://localhost:4100)…"
node src/index.js &
BACK_PID=$!

# --- Frontend ---
cd "$ROOT"
if [ ! -d node_modules ]; then
  echo "📦 Installation des dépendances frontend…"
  npm install
fi
[ -f .env ] || cp .env.example .env
echo "🚀 Démarrage du frontend (http://localhost:4000)…"
npm run dev &
FRONT_PID=$!

echo ""
echo "════════════════════════════════════════════════════"
echo "  ✅ LycéoSmart est lancé !"
echo "  🌐 Ouvre :  http://localhost:4000"
echo ""
echo "  Comptes de démonstration :"
echo "   • Censeur     : censeur@lycee.bj    / Censeur@2024"
echo "   • Enseignant  : enseignant@lycee.bj / Prof@2024"
echo "   • Parent      : parent@lycee.bj     / Parent@2024"
echo ""
echo "  (Ctrl+C pour tout arrêter)"
echo "════════════════════════════════════════════════════"

# Arrêt propre des deux process au Ctrl+C
trap "echo '🛑 Arrêt…'; kill $BACK_PID $FRONT_PID 2>/dev/null; exit 0" INT TERM
wait
