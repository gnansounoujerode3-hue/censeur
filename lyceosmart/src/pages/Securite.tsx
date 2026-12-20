// Page "Sécurité" accessible à tout utilisateur connecté : gestion de la 2FA.
import { useState } from 'react';
import { ShieldCheck, ShieldOff, AlertCircle, CheckCircle } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { apiFetch } from '../lib/api';
import { useAuth } from '../auth/AuthContext';

export default function Securite() {
  const { user, refreshProfile } = useAuth();
  const [qr, setQr] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const enabled = !!user?.totp_enabled;

  const startSetup = async () => {
    setMsg(null);
    setLoading(true);
    try {
      const data = await apiFetch<{ secret: string; qrDataUrl: string }>('/api/auth/2fa/setup', {
        method: 'POST',
      });
      setSecret(data.secret);
      setQr(data.qrDataUrl);
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Erreur.' });
    } finally {
      setLoading(false);
    }
  };

  const enable = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setLoading(true);
    try {
      await apiFetch('/api/auth/2fa/enable', {
        method: 'POST',
        body: JSON.stringify({ totp: code.trim() }),
      });
      setQr(null);
      setSecret(null);
      setCode('');
      await refreshProfile();
      setMsg({ type: 'ok', text: 'Double authentification activée.' });
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Code invalide.' });
    } finally {
      setLoading(false);
    }
  };

  const disable = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setLoading(true);
    try {
      await apiFetch('/api/auth/2fa/disable', {
        method: 'POST',
        body: JSON.stringify({ password }),
      });
      setPassword('');
      await refreshProfile();
      setMsg({ type: 'ok', text: 'Double authentification désactivée.' });
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Mot de passe incorrect.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Sécurité du compte</h1>
        <p className="text-slate-500 mt-1">Protégez votre compte avec la double authentification.</p>
      </div>

      {msg && (
        <div className={`flex items-start gap-2 p-3 rounded-xl text-sm border ${
          msg.type === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                            : 'bg-red-50 border-red-200 text-red-700'}`}>
          {msg.type === 'ok' ? <CheckCircle size={18} className="mt-0.5" /> : <AlertCircle size={18} className="mt-0.5" />}
          <span>{msg.text}</span>
        </div>
      )}

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Double authentification (2FA)</CardTitle>
            {enabled
              ? <Badge variant="success">Activée</Badge>
              : <Badge variant="warning">Désactivée</Badge>}
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          {enabled ? (
            <form onSubmit={disable} className="space-y-4">
              <p className="text-sm text-slate-600 flex items-center gap-2">
                <ShieldCheck className="text-emerald-600" size={20} />
                Votre compte est protégé par un code à usage unique.
              </p>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Mot de passe (pour désactiver)
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-emerald-500 outline-none"
                  required
                />
              </div>
              <Button type="submit" variant="danger" disabled={loading} className="gap-2">
                <ShieldOff size={18} /> Désactiver la 2FA
              </Button>
            </form>
          ) : qr ? (
            <form onSubmit={enable} className="space-y-4">
              <p className="text-sm text-slate-600">
                1. Scannez ce QR code avec Google Authenticator, Authy, etc.
              </p>
              <div className="flex justify-center">
                <img src={qr} alt="QR code 2FA" className="w-44 h-44 rounded-xl border border-slate-200" />
              </div>
              <p className="text-xs text-slate-500 text-center">
                Clé manuelle : <code className="bg-slate-100 px-1.5 py-0.5 rounded">{secret}</code>
              </p>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  2. Saisissez le code généré
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="123456"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 tracking-[0.4em] font-mono focus:border-emerald-500 outline-none"
                  required
                />
              </div>
              <Button type="submit" disabled={loading}>Activer la 2FA</Button>
            </form>
          ) : (
            <>
              <p className="text-sm text-slate-600">
                Ajoutez une couche de sécurité supplémentaire : un code temporaire sera demandé
                à chaque connexion, en plus de votre mot de passe.
              </p>
              <Button onClick={startSetup} disabled={loading} className="gap-2">
                <ShieldCheck size={18} /> Configurer la 2FA
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
