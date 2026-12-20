// Contexte d'authentification (access token en mémoire + refresh par cookie).
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  apiFetch,
  setAccessToken,
  tryRefresh,
} from "../lib/api";

export type UserRole = "admin" | "censeur" | "enseignant" | "parent";

export interface AuthUser {
  id: number;
  email: string;
  role: UserRole;
  nom: string;
  prenom: string;
  totp_enabled?: boolean;
}

// Résultat de login : soit connecté, soit 2FA requise.
export type LoginResult =
  | { status: "success"; user: AuthUser }
  | { status: "2fa_required" };

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string, totp?: string) => Promise<LoginResult>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  // Au démarrage : tenter un refresh silencieux (cookie httpOnly), puis charger le profil.
  useEffect(() => {
    (async () => {
      const ok = await tryRefresh();
      if (ok) {
        try {
          const data = await apiFetch<{ user: AuthUser }>("/api/auth/me");
          setUser(data.user);
        } catch {
          setUser(null);
        }
      }
      setLoading(false);
    })();
  }, []);

  async function login(
    email: string,
    password: string,
    totp?: string
  ): Promise<LoginResult> {
    const data = await apiFetch<{
      accessToken?: string;
      user?: AuthUser;
      twoFactorRequired?: boolean;
    }>("/api/auth/login", {
      method: "POST",
      skipAuthRefresh: true,
      body: JSON.stringify({ email, password, ...(totp ? { totp } : {}) }),
    });

    if (data.twoFactorRequired) return { status: "2fa_required" };

    setAccessToken(data.accessToken ?? null);
    setUser(data.user ?? null);
    return { status: "success", user: data.user as AuthUser };
  }

  async function logout() {
    try {
      await apiFetch("/api/auth/logout", { method: "POST", skipAuthRefresh: true });
    } catch {
      /* on déconnecte localement quoi qu'il arrive */
    }
    setAccessToken(null);
    setUser(null);
  }

  async function refreshProfile() {
    const data = await apiFetch<{ user: AuthUser }>("/api/auth/me");
    setUser(data.user);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth doit être utilisé dans <AuthProvider>.");
  return ctx;
}
