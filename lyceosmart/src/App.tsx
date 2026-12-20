import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Login from './pages/Login';
import { AuthProvider } from './auth/AuthContext';
import ProtectedRoute from './auth/ProtectedRoute';

// Censeur pages
import CenseurDashboard from './pages/censeur/Dashboard';
import CenseurPresences from './pages/censeur/Presences';
import CenseurPersonnel from './pages/censeur/Personnel';
import CenseurEmploiTemps from './pages/censeur/EmploiTemps';
import CenseurAlertes from './pages/censeur/Alertes';
import CenseurRapports from './pages/censeur/Rapports';
import CenseurPointsAcces from './pages/censeur/PointsAcces';
import CenseurEleves from './pages/censeur/Eleves';
import CenseurSysteme from './pages/censeur/Systeme';
import CenseurSurveillance from './pages/censeur/Surveillance';
import CenseurParametres from './pages/censeur/Parametres';
import CenseurEnrolement from './pages/censeur/Enrolement';

// Enseignant pages
import EnseignantAccueil from './pages/enseignant/Accueil';
import EnseignantMesClasses from './pages/enseignant/MesClasses';
import EnseignantCahierTexte from './pages/enseignant/CahierTexte';
import EnseignantEmploiTemps from './pages/enseignant/EmploiTemps';

// Parent pages
import ParentAccueil from './pages/parent/Accueil';
import ParentPresences from './pages/parent/Presences';
import ParentAlertes from './pages/parent/Alertes';

// Pages transverses / auth
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Securite from './pages/Securite';
import Utilisateurs from './pages/censeur/Utilisateurs';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Login & pages publiques */}
          <Route path="/" element={<Login />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          {/* Censeur Routes (protégées) */}
          <Route element={<ProtectedRoute allow="censeur" />}>
            <Route path="/censeur" element={<Layout />}>
              <Route index element={<CenseurDashboard />} />
              <Route path="eleves" element={<CenseurEleves />} />
              <Route path="presences" element={<CenseurPresences />} />
              <Route path="personnel" element={<CenseurPersonnel />} />
              <Route path="emploi-temps" element={<CenseurEmploiTemps />} />
              <Route path="alertes" element={<CenseurAlertes />} />
              <Route path="rapports" element={<CenseurRapports />} />
              <Route path="acces" element={<CenseurPointsAcces />} />
              <Route path="surveillance" element={<CenseurSurveillance />} />
              <Route path="utilisateurs" element={<Utilisateurs />} />
              <Route path="enrolement" element={<CenseurEnrolement />} />
              <Route path="parametres" element={<CenseurParametres />} />
              <Route path="systeme" element={<CenseurSysteme />} />
              <Route path="securite" element={<Securite />} />
            </Route>
          </Route>

          {/* Enseignant Routes (protégées) */}
          <Route element={<ProtectedRoute allow="enseignant" />}>
            <Route path="/enseignant" element={<Layout />}>
              <Route index element={<EnseignantAccueil />} />
              <Route path="classes" element={<EnseignantMesClasses />} />
              <Route path="cahier-texte" element={<EnseignantCahierTexte />} />
              <Route path="emploi-temps" element={<EnseignantEmploiTemps />} />
              <Route path="securite" element={<Securite />} />
            </Route>
          </Route>

          {/* Parent Routes (protégées) */}
          <Route element={<ProtectedRoute allow="parent" />}>
            <Route path="/parent" element={<Layout />}>
              <Route index element={<ParentAccueil />} />
              <Route path="presences" element={<ParentPresences />} />
              <Route path="alertes" element={<ParentAlertes />} />
              <Route path="securite" element={<Securite />} />
            </Route>
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
