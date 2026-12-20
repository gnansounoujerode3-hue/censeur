import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, User, Lock, ArrowRight, Shield, Users, UserCheck, AlertCircle, KeyRound } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { useAuth } from '../auth/AuthContext';

// Type local purement cosmétique : sélecteur visuel de l'écran de connexion.
// (le vrai rôle est déterminé par le serveur après authentification)
type RoleVisuel = 'censeur' | 'enseignant' | 'parent';

const roles: { id: RoleVisuel; label: string; description: string; icon: React.ReactNode; color: string }[] = [
  {
    id: 'censeur',
    label: 'Censeur',
    description: 'Administration et supervision',
    icon: <Shield size={24} />,
    color: 'from-emerald-500 to-teal-600',
  },
  {
    id: 'enseignant',
    label: 'Enseignant',
    description: 'Gestion des classes',
    icon: <Users size={24} />,
    color: 'from-blue-500 to-indigo-600',
  },
  {
    id: 'parent',
    label: 'Parent',
    description: 'Suivi de l\'enfant',
    icon: <UserCheck size={24} />,
    color: 'from-purple-500 to-violet-600',
  },
];

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [selectedRole, setSelectedRole] = useState<RoleVisuel>('censeur');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Étape 2FA : si le serveur la réclame, on affiche le champ de code.
  const [needsTotp, setNeedsTotp] = useState(false);
  const [totp, setTotp] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      // Connexion réelle via l'API. Le rôle de redirection vient du serveur,
      // pas du bouton sélectionné (qui n'est plus qu'une aide visuelle).
      const result = await login(email.trim(), password, needsTotp ? totp.trim() : undefined);
      if (result.status === '2fa_required') {
        setNeedsTotp(true);
        setError(null);
        return;
      }
      // L'admin développeur atterrit dans l'espace censeur (accès complet).
      const home = result.user.role === 'admin' ? '/censeur' : `/${result.user.role}`;
      navigate(home);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connexion impossible.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-emerald-50 flex">
      {/* Left side - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-emerald-600 via-teal-600 to-emerald-700 p-12 flex-col justify-between relative overflow-hidden">
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-20 w-64 h-64 rounded-full bg-white blur-3xl" />
          <div className="absolute bottom-20 right-20 w-96 h-96 rounded-full bg-white blur-3xl" />
        </div>

        <div className="relative">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
              <GraduationCap className="text-white" size={32} />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white">LycéoSmart</h1>
              <p className="text-emerald-100">Système de Gestion Scolaire</p>
            </div>
          </div>
        </div>

        <div className="relative space-y-8">
          <div>
            <h2 className="text-4xl font-bold text-white leading-tight">
              Automatisation et sécurisation des services du censorat
            </h2>
            <p className="mt-4 text-lg text-emerald-100 leading-relaxed">
              Solution intelligente pour les lycées béninois avec pointage RFID en classe, surveillance du portail et suivi des présences en temps réel.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4">
              <div className="text-3xl font-bold text-white">99%</div>
              <div className="text-emerald-100 text-sm">Disponibilité système</div>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4">
              <div className="text-3xl font-bold text-white">&lt;3s</div>
              <div className="text-emerald-100 text-sm">Temps de pointage</div>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4">
              <div className="text-3xl font-bold text-white">TP-Link</div>
              <div className="text-emerald-100 text-sm">Caméra du portail</div>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4">
              <div className="text-3xl font-bold text-white">24/7</div>
              <div className="text-emerald-100 text-sm">Mode hors-ligne</div>
            </div>
          </div>
        </div>

        <div className="relative">
          <p className="text-emerald-100 text-sm">
            © 2024 LycéoSmart - Bénin. Tous droits réservés.
          </p>
        </div>
      </div>

      {/* Right side - Login form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center justify-center gap-3 mb-8">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
              <GraduationCap className="text-white" size={28} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-800">LycéoSmart</h1>
              <p className="text-sm text-slate-500">Gestion Scolaire</p>
            </div>
          </div>

          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-slate-800">Bienvenue</h2>
            <p className="text-slate-500 mt-2">Connectez-vous pour accéder à votre espace</p>
          </div>

          {/* Role selection */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-slate-700 mb-3">
              Type de compte
            </label>
            <div className="grid grid-cols-3 gap-3">
              {roles.map((role) => (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => setSelectedRole(role.id)}
                  className={`p-4 rounded-xl border-2 transition-all ${
                    selectedRole === role.id
                      ? 'border-emerald-500 bg-emerald-50'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${role.color} flex items-center justify-center text-white mx-auto mb-2`}>
                    {role.icon}
                  </div>
                  <div className="text-sm font-medium text-slate-800">{role.label}</div>
                  <div className="text-xs text-slate-500 mt-1">{role.description}</div>
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Identifiant / Email
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                <input
                  type="text"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={selectedRole === 'parent' ? 'ID-PARENT-2024' : 'votre.email@lycee.bj'}
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Mot de passe
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  disabled={needsTotp}
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none transition-all disabled:bg-slate-50 disabled:text-slate-400"
                />
              </div>
            </div>

            {/* Étape 2FA : champ code de vérification */}
            {needsTotp && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Code de vérification (2FA)
                </label>
                <div className="relative">
                  <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                  <input
                    type="text"
                    inputMode="numeric"
                    autoFocus
                    value={totp}
                    onChange={(e) => setTotp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="123456"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 tracking-[0.4em] font-mono focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none transition-all"
                  />
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  Saisissez le code à 6 chiffres de votre application d'authentification.
                </p>
              </div>
            )}

            {!needsTotp && (
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  <span className="text-sm text-slate-600">Se souvenir de moi</span>
                </label>
                <Link to="/forgot-password" className="text-sm text-emerald-600 hover:text-emerald-700 font-medium">
                  Mot de passe oublié ?
                </Link>
              </div>
            )}

            <Button type="submit" className="w-full gap-2" disabled={isLoading}>
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  {needsTotp ? 'Vérifier' : 'Se connecter'}
                  <ArrowRight size={18} />
                </>
              )}
            </Button>

            {needsTotp && (
              <button
                type="button"
                onClick={() => { setNeedsTotp(false); setTotp(''); setError(null); }}
                className="w-full text-sm text-slate-500 hover:text-slate-700"
              >
                ← Revenir à la connexion
              </button>
            )}
          </form>

          <div className="mt-8 p-4 bg-slate-50 rounded-xl border border-slate-200">
            <p className="text-sm font-medium text-slate-700 mb-2">Comptes de démonstration</p>
            <ul className="text-xs text-slate-500 space-y-1">
              <li><strong>Censeur :</strong> censeur@lycee.bj / Censeur@2024</li>
              <li><strong>Enseignant :</strong> enseignant@lycee.bj / Prof@2024</li>
              <li><strong>Parent :</strong> parent@lycee.bj / Parent@2024</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
