@echo off
REM Demarrage tout-en-un de LyceoSmart en mode developpement (Windows).
setlocal

cd /d "%~dp0"
echo Projet : %cd%

REM --- Backend ---
cd server
if not exist node_modules (
  echo Installation des dependances backend...
  call npm install
)
if not exist .env copy .env.example .env >nul
if not exist data.sqlite (
  echo Creation de la base + donnees de demo...
  call npm run seed:all
)
echo Demarrage du backend (http://localhost:4100)...
start "LyceoSmart - Backend" cmd /k "node src/index.js"

REM --- Frontend ---
cd ..
if not exist node_modules (
  echo Installation des dependances frontend...
  call npm install
)
if not exist .env copy .env.example .env >nul
echo Demarrage du frontend (http://localhost:4000)...
start "LyceoSmart - Frontend" cmd /k "npm run dev"

echo.
echo ====================================================
echo   LyceoSmart est lance !
echo   Ouvre :  http://localhost:4000
echo.
echo   Comptes de demonstration :
echo    - Censeur     : censeur@lycee.bj    / Censeur@2024
echo    - Enseignant  : enseignant@lycee.bj / Prof@2024
echo    - Parent      : parent@lycee.bj     / Parent@2024
echo ====================================================
echo.
echo Deux fenetres se sont ouvertes (backend + frontend).
echo Ferme-les pour arreter l'application.
pause
