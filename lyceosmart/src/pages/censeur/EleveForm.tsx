// Formulaire de création / édition d'un élève.
import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { createEleve, updateEleve } from '../../lib/data';
import { useAuth } from '../../auth/AuthContext';
import type { Eleve, ClasseScolaire } from '../../types';

interface Props {
  initial?: Eleve | null;       // si présent -> édition
  classes: ClasseScolaire[];    // pour le menu déroulant des classes
  onSaved: () => void;
  onCancel: () => void;
}

export default function EleveForm({ initial, classes, onSaved, onCancel }: Props) {
  const { user } = useAuth();
  const estAdmin = user?.role === 'admin';   // le champ badge n'est visible qu'à l'admin
  const isEdit = !!initial;
  const [form, setForm] = useState({
    matricule: initial?.matricule ?? '',
    nom: initial?.nom ?? '',
    prenom: initial?.prenom ?? '',
    classe: initial?.classe ?? (classes[0]?.nom ?? ''),
    dateNaissance: initial?.dateNaissance?.slice(0, 10) ?? '',
    badgeUid: initial?.badgeUid ?? '',
    telephone: initial?.contactParent?.telephone ?? '',
    emailParent: initial?.contactParent?.email ?? '',
    nomParent: initial?.contactParent?.nomParent ?? '',
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const payload: Partial<Eleve> = {
      matricule: form.matricule.trim(),
      nom: form.nom.trim(),
      prenom: form.prenom.trim(),
      classe: form.classe,
      dateNaissance: form.dateNaissance || undefined,
      ...(estAdmin ? { badgeUid: form.badgeUid.trim() || undefined } : {}),
      contactParent: {
        telephone: form.telephone.trim(),
        email: form.emailParent.trim(),
        nomParent: form.nomParent.trim(),
      },
    };
    try {
      if (isEdit && initial) await updateEleve(initial.id, payload);
      else await createEleve(payload);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Enregistrement impossible.');
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    'w-full px-3 py-2 rounded-lg border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none';

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && (
        <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Matricule *</label>
          <input
            className={`${inputCls} disabled:bg-slate-50 disabled:text-slate-400`}
            required
            disabled={isEdit}
            value={form.matricule}
            onChange={(e) => set('matricule', e.target.value)}
            placeholder="ELV-2024-007"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Classe *</label>
          <select className={`${inputCls} bg-white`} value={form.classe} onChange={(e) => set('classe', e.target.value)} required>
            {classes.map((c) => (
              <option key={c.id} value={c.nom}>{c.nom}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Prénom *</label>
          <input className={inputCls} required value={form.prenom} onChange={(e) => set('prenom', e.target.value)} />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Nom *</label>
          <input className={inputCls} required value={form.nom} onChange={(e) => set('nom', e.target.value)} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Date de naissance</label>
          <input type="date" className={inputCls} value={form.dateNaissance} onChange={(e) => set('dateNaissance', e.target.value)} />
        </div>
        {estAdmin && (
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Badge UID</label>
            <input className={inputCls} value={form.badgeUid} onChange={(e) => set('badgeUid', e.target.value)} placeholder="A1B2C3D4" />
          </div>
        )}
      </div>

      <div className="pt-2 border-t border-slate-100">
        <p className="text-sm font-semibold text-slate-700 mb-3">Contact parent</p>
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Nom du parent</label>
            <input className={inputCls} value={form.nomParent} onChange={(e) => set('nomParent', e.target.value)} placeholder="M./Mme ..." />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Téléphone</label>
              <input className={inputCls} value={form.telephone} onChange={(e) => set('telephone', e.target.value)} placeholder="+229 ..." />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
              <input type="email" className={inputCls} value={form.emailParent} onChange={(e) => set('emailParent', e.target.value)} />
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>Annuler</Button>
        <Button type="submit" disabled={saving}>{saving ? 'Enregistrement…' : isEdit ? 'Enregistrer' : 'Créer'}</Button>
      </div>
    </form>
  );
}
