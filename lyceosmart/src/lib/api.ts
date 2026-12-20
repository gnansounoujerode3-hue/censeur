// Client HTTP centralisé.
// Sécurité : l'access token est gardé EN MÉMOIRE (pas localStorage) pour limiter
// le risque XSS. La session longue durée repose sur le refresh token en cookie
// httpOnly géré par le navigateur. En cas de 401, on tente un refresh automatique.
const BASE_URL = import.meta.env.VITE_API_URL ?? "";

let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}
export function getAccessToken(): string | null {
  return accessToken;
}

interface ApiOptions extends RequestInit {
  // évite une boucle infinie de refresh
  _retry?: boolean;
  // certaines routes (login, refresh) ne doivent pas déclencher le refresh auto
  skipAuthRefresh?: boolean;
}

export async function apiFetch<T = unknown>(
  path: string,
  options: ApiOptions = {}
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: "include", // indispensable pour envoyer/recevoir le cookie refresh
  });

  // Tentative de refresh transparent si l'access token a expiré.
  if (res.status === 401 && !options._retry && !options.skipAuthRefresh) {
    const refreshed = await tryRefresh();
    if (refreshed) {
      return apiFetch<T>(path, { ...options, _retry: true });
    }
  }

  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    /* pas de corps JSON */
  }

  if (!res.ok) {
    const message = (data as { error?: string })?.error || `Erreur ${res.status}`;
    throw new Error(message);
  }
  return data as T;
}

// Tente de renouveler l'access token grâce au cookie refresh.
let refreshing: Promise<boolean> | null = null;
export function tryRefresh(): Promise<boolean> {
  if (refreshing) return refreshing;
  refreshing = (async () => {
    try {
      const res = await fetch(`${BASE_URL}/api/auth/refresh`, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) return false;
      const data = (await res.json()) as { accessToken: string };
      setAccessToken(data.accessToken);
      return true;
    } catch {
      return false;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

// Télécharge un fichier binaire authentifié (PDF/Excel) et déclenche le download.
// Gère le rafraîchissement automatique du token sur 401.
export async function downloadFile(
  path: string,
  filename: string,
  _retry = false
): Promise<void> {
  const headers: Record<string, string> = {};
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const res = await fetch(`${BASE_URL}${path}`, {
    headers,
    credentials: "include",
  });

  if (res.status === 401 && !_retry) {
    const ok = await tryRefresh();
    if (ok) return downloadFile(path, filename, true);
  }

  if (!res.ok) {
    let message = `Erreur ${res.status}`;
    try {
      const data = await res.json();
      if (data?.error) message = data.error;
    } catch {
      /* corps non-JSON */
    }
    throw new Error(message);
  }

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// Récupère un binaire authentifié (image/GIF) et renvoie une URL d'objet
// utilisable dans <img src="...">. Pense à URL.revokeObjectURL() ensuite.
export async function fetchAuthenticatedStream(path: string, signal: AbortSignal): Promise<Response> {
  const headers: Record<string, string> = {};
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  let res = await fetch(`${BASE_URL}${path}`, { headers, credentials: "include", signal });
  if (res.status === 401) {
    const ok = await tryRefresh();
    if (ok) {
      const refreshedHeaders: Record<string, string> = {};
      if (accessToken) refreshedHeaders.Authorization = `Bearer ${accessToken}`;
      res = await fetch(`${BASE_URL}${path}`, {
        headers: refreshedHeaders,
        credentials: "include",
        signal,
      });
    }
  }
  if (!res.ok) {
    let message = `Erreur ${res.status}`;
    try {
      const data = await res.json();
      if (data?.error) message = data.error;
    } catch { /* réponse non JSON */ }
    throw new Error(message);
  }
  return res;
}

export async function fetchBlobUrl(path: string): Promise<string> {
  const headers: Record<string, string> = {};
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  let res = await fetch(`${BASE_URL}${path}`, { headers, credentials: "include" });
  if (res.status === 401) {
    const ok = await tryRefresh();
    if (ok) {
      const h2: Record<string, string> = {};
      if (accessToken) h2.Authorization = `Bearer ${accessToken}`;
      res = await fetch(`${BASE_URL}${path}`, { headers: h2, credentials: "include" });
    }
  }
  if (!res.ok) throw new Error(`Erreur ${res.status}`);
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}
