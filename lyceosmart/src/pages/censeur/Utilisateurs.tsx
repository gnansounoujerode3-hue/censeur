// Administration des comptes utilisateurs — réservée au censeur.
import { useEffect, useState } from 'react';
import { Users, Plus, Pencil, Trash2, X, AlertCircle, ShieldCheck } from 'lucide-react';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../../components/ui/Table';
import { apiFetch } from '../../lib/api';
import { useAuth } from '../../auth/AuthContext';

type Role = 'admin' | 'censeur' | 'enseignant' | 'parent';

interface AdminUser {
  id: number;
  email: string;
  role: Role;
  nom: string;
  prenom: string;
  actif: boolean;
  totp_enabled: boolean;
  cree_le: string;
}

const roleBadge: Record<Role, 'success' | 'info' | 'default' | 'danger'> = {
  admin: 'danger',
  censeur: 'success',
  enseignant: 'info',
  parent: 'default',
};

const emptyForm = { email: '', password: '', role: 'enseignant' as Role, nom: '', prenom: '' };

export default function Utilisateurs() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modal, setModal] = useState<'create' | 'edit' | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [editId, setEditId] = useState<number | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<{ users: AdminUser[] }>('/api/admin/users');
      setUsers(data.users);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de chargement.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => {
    setForm({ ...emptyForm });
    setEditId(null);
    setFormError(null);
    setModal('create');
  };

  const openEdit = (u: AdminUser) => {
    setForm({ email: u.email, password: '', role: u.role, nom: u.nom, prenom: u.prenom });
    setEditId(u.id);
    setFormError(null);
    setModal('edit');
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      if (modal === 'create') {
        await apiFetch('/api/admin/users', { method: 'POST', body: JSON.stringify(form) });
      } else if (editId) {
        const payload: Record<string, unknown> = {
          role: form.role, nom: form.nom, prenom: form.prenom,
        };
        if (form.password) payload.password = form.password;
        await apiFetch(`/api/admin/users/${editId}`, { method: 'PUT', body: JSON.stringify(payload) });
      }
      setModal(null);
      await load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Erreur.');
    }
  };

  const toggleActif = async (u: AdminUser) => {
    try {
      await apiFetch(`/api/admin/users/${u.id}`, {
        method: 'PUT', body: JSON.stringify({ actif: !u.actif }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur.');
    }
  };

  const remove = async (u: AdminUser) => {
    if (!confirm(`Supprimer le compte de ${u.prenom} ${u.nom} ?`)) return;
    try {
      await apiFetch(`/api/admin/users/${u.id}`, { method: 'DELETE' });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Users className="text-emerald-600" /> Gestion des comptes
          </h1>
          <p className="text-slate-500 mt-1">Créez et gérez les accès des utilisateurs.</p>
        </div>
        <Button onClick={openCreate} className="gap-2"><Plus size={18} /> Nouveau compte</Button>
      </div>

      {error && (
        <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          <AlertCircle size={18} className="mt-0.5" /> <span>{error}</span>
        </div>
      )}

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-10 text-center text-slate-400">Chargement…</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Utilisateur</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Rôle</TableHead>
                  <TableHead>2FA</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className="font-medium text-slate-800">{u.prenom} {u.nom}</TableCell>
                    <TableCell className="text-slate-500">{u.email}</TableCell>
                    <TableCell><Badge variant={roleBadge[u.role]}>{u.role}</Badge></TableCell>
                    <TableCell>
                      {u.totp_enabled
                        ? <span className="inline-flex items-center gap-1 text-emerald-600 text-sm"><ShieldCheck size={16} /> Oui</span>
                        : <span className="text-slate-400 text-sm">Non</span>}
                    </TableCell>
                    <TableCell>
                      <button onClick={() => toggleActif(u)}>
                        {u.actif
                          ? <Badge variant="success">Actif</Badge>
                          : <Badge variant="danger">Inactif</Badge>}
                      </button>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <button onClick={() => openEdit(u)} className="p-2 rounded-lg hover:bg-slate-100 text-slate-600" title="Modifier">
                          <Pencil size={16} />
                        </button>
                        <button onClick={() => remove(u)} className="p-2 rounded-lg hover:bg-red-50 text-red-500" title="Supprimer">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {modal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-800">
                {modal === 'create' ? 'Nouveau compte' : 'Modifier le compte'}
              </h2>
              <button onClick={() => setModal(null)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={submit} className="p-5 space-y-4">
              {formError && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                  <AlertCircle size={18} className="mt-0.5" /> <span>{formError}</span>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Prénom</label>
                  <input value={form.prenom} onChange={(e) => setForm({ ...form, prenom: e.target.value })}
                    required className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:border-emerald-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Nom</label>
                  <input value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })}
                    required className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:border-emerald-500 outline-none" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                <input type="email" value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required disabled={modal === 'edit'}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:border-emerald-500 outline-none disabled:bg-slate-50 disabled:text-slate-400" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Rôle</label>
                <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:border-emerald-500 outline-none bg-white">
                  {currentUser?.role === 'admin' && <option value="admin">Administrateur</option>}
                  <option value="censeur">Censeur</option>
                  <option value="enseignant">Enseignant</option>
                  <option value="parent">Parent</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  {modal === 'create' ? 'Mot de passe' : 'Nouveau mot de passe (optionnel)'}
                </label>
                <input type="password" value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  required={modal === 'create'} minLength={8} placeholder="Min. 8 caractères"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:border-emerald-500 outline-none" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setModal(null)}>Annuler</Button>
                <Button type="submit">{modal === 'create' ? 'Créer' : 'Enregistrer'}</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
