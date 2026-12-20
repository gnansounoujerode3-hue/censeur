// Garde de route : bloque l'accès si l'utilisateur n'est pas connecté,
// ou s'il n'a pas l'un des rôles autorisés.
// NB : c'est un confort UX. La vraie sécurité reste le contrôle de rôle
// effectué par l'API (un utilisateur malveillant peut contourner le front).
import { Navigate, Outlet } from "react-router-dom";
import { useAuth, type UserRole } from "./AuthContext";

export default function ProtectedRoute({ allow }: { allow: UserRole }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-emerald-200 border-t-emerald-600 rounded-full animate-spin" />
      </div>
    );
  }

  // Pas connecté -> retour au login.
  if (!user) return <Navigate to="/" replace />;

  // L'admin (développeur) est un super-rôle : il accède à tous les espaces.
  if (user.role === "admin") return <Outlet />;

  // Connecté mais mauvais rôle -> renvoyé vers son propre espace.
  if (user.role !== allow) return <Navigate to={`/${user.role}`} replace />;

  return <Outlet />;
}
