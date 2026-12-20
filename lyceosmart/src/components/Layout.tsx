import { useState } from 'react';
import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import {
  LayoutDashboard, Users, UserCheck, Bell, Calendar,
  FileText, LogOut, Menu, X, ChevronDown, Shield,
  GraduationCap, Home, UserCog, ShieldCheck, Server, CreditCard, SlidersHorizontal, Video
} from 'lucide-react';
import { cn } from '../utils/cn';

interface NavItem {
  label: string;
  icon: React.ReactNode;
  path: string;
  children?: { label: string; path: string }[];
}

const censeurNav: NavItem[] = [
  { label: 'Tableau de bord', icon: <LayoutDashboard size={20} />, path: '/censeur' },
  { label: 'Élèves', icon: <GraduationCap size={20} />, path: '/censeur/eleves' },
  { label: 'Présences', icon: <UserCheck size={20} />, path: '/censeur/presences' },
  { label: 'Personnel', icon: <Users size={20} />, path: '/censeur/personnel' },
  { label: 'Emplois du temps', icon: <Calendar size={20} />, path: '/censeur/emploi-temps' },
  { label: 'Alertes', icon: <Bell size={20} />, path: '/censeur/alertes' },
  { label: 'Rapports', icon: <FileText size={20} />, path: '/censeur/rapports' },
  { label: 'Points d\'accès', icon: <Shield size={20} />, path: '/censeur/acces' },
  { label: 'Surveillance', icon: <Video size={20} />, path: '/censeur/surveillance' },
  { label: 'Comptes', icon: <UserCog size={20} />, path: '/censeur/utilisateurs' },
  { label: 'Sécurité', icon: <ShieldCheck size={20} />, path: '/censeur/securite' },
];

const enseignantNav: NavItem[] = [
  { label: 'Accueil', icon: <Home size={20} />, path: '/enseignant' },
  { label: 'Mes classes', icon: <GraduationCap size={20} />, path: '/enseignant/classes' },
  { label: 'Cahier de texte', icon: <FileText size={20} />, path: '/enseignant/cahier-texte' },
  { label: 'Emploi du temps', icon: <Calendar size={20} />, path: '/enseignant/emploi-temps' },
  { label: 'Sécurité', icon: <ShieldCheck size={20} />, path: '/enseignant/securite' },
];

const parentNav: NavItem[] = [
  { label: 'Accueil', icon: <Home size={20} />, path: '/parent' },
  { label: 'Présences', icon: <UserCheck size={20} />, path: '/parent/presences' },
  { label: 'Alertes', icon: <Bell size={20} />, path: '/parent/alertes' },
  { label: 'Sécurité', icon: <ShieldCheck size={20} />, path: '/parent/securite' },
];

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  const roleLabels: Record<string, string> = {
    admin: 'Administrateur',
    censeur: 'Censeur',
    enseignant: 'Enseignant',
    parent: 'Parent',
  };

  // Entrées supplémentaires réservées à l'admin système.
  const adminItems: NavItem[] = [
    { label: 'Enrôlement', icon: <CreditCard size={20} />, path: '/censeur/enrolement' },
    { label: 'Paramètres', icon: <SlidersHorizontal size={20} />, path: '/censeur/parametres' },
    { label: 'Système', icon: <Server size={20} />, path: '/censeur/systeme' },
  ];

  const getNavItems = () => {
    if (location.pathname.startsWith('/censeur')) {
      return user?.role === 'admin' ? [...censeurNav, ...adminItems] : censeurNav;
    }
    if (location.pathname.startsWith('/enseignant')) return enseignantNav;
    if (location.pathname.startsWith('/parent')) return parentNav;
    return censeurNav;
  };

  const getRole = () => {
    // Identité réelle de l'utilisateur connecté (issue de l'API).
    if (user) {
      return {
        name: roleLabels[user.role] ?? user.role,
        title: `${user.prenom} ${user.nom}`,
      };
    }
    // Repli si le contexte n'est pas encore prêt.
    if (location.pathname.startsWith('/enseignant')) return { name: 'Enseignant', title: '' };
    if (location.pathname.startsWith('/parent')) return { name: 'Parent', title: '' };
    return { name: 'Censeur', title: '' };
  };

  const navItems = getNavItems();
  const currentRole = getRole();

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Mobile header */}
      <header className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-white border-b border-slate-200 z-50 flex items-center justify-between px-4">
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 rounded-lg hover:bg-slate-100"
        >
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
            <GraduationCap className="text-white" size={18} />
          </div>
          <span className="font-semibold text-slate-800">LycéoSmart</span>
        </div>
        <div className="w-10" />
      </header>

      {/* Mobile menu overlay */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-40"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed top-0 left-0 h-full bg-white border-r border-slate-200 z-50 transition-all duration-300 flex flex-col',
          sidebarOpen ? 'w-64' : 'w-20',
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        {/* Logo */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shrink-0">
              <GraduationCap className="text-white" size={22} />
            </div>
            {sidebarOpen && (
              <div>
                <h1 className="font-bold text-slate-800">LycéoSmart</h1>
                <p className="text-xs text-slate-500">Gestion Scolaire</p>
              </div>
            )}
          </div>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="hidden lg:flex p-1.5 rounded-lg hover:bg-slate-100 text-slate-400"
          >
            <ChevronDown
              size={18}
              className={cn('transition-transform', sidebarOpen ? '-rotate-90' : 'rotate-90')}
            />
          </button>
        </div>

        {/* Role badge */}
        <div className={cn('p-4 border-b border-slate-200', !sidebarOpen && 'px-3')}>
          <div className={cn(
            'rounded-xl bg-gradient-to-r from-emerald-50 to-teal-50 p-3',
            !sidebarOpen && 'p-2'
          )}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-white font-semibold shrink-0">
                {currentRole.title.charAt(0)}
              </div>
              {sidebarOpen && (
                <div className="overflow-hidden">
                  <p className="font-medium text-slate-800 truncate">{currentRole.title}</p>
                  <p className="text-xs text-emerald-600">{currentRole.name}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all',
                  isActive
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-200'
                    : 'text-slate-600 hover:bg-slate-100',
                  !sidebarOpen && 'justify-center px-2'
                )}
              >
                {item.icon}
                {sidebarOpen && <span className="font-medium">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Bottom section */}
        <div className="shrink-0 p-3 border-t border-slate-200">
          <button
            type="button"
            onClick={handleLogout}
            className={cn(
              'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-600 hover:bg-red-50 hover:text-red-600 transition-all',
              !sidebarOpen && 'justify-center px-2'
            )}
          >
            <LogOut size={20} />
            {sidebarOpen && <span className="font-medium">Déconnexion</span>}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main
        className={cn(
          'min-h-screen transition-all duration-300 pt-16 lg:pt-0',
          sidebarOpen ? 'lg:ml-64' : 'lg:ml-20'
        )}
      >
        <Outlet />
      </main>
    </div>
  );
}
