// Formulaire de création / édition d'un membre du personnel.
import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { createPersonnel, updatePersonnel } from '../../lib/data';
import { useAuth } from '../../auth/AuthContext';
import type { Personnel, PersonnelType } from '../../types';

interface Props {
  initial?: Personnel | null; // si présent -> édition
  onSaved: () => void;
  onCancel: () => void;
}

const types: { value: PersonnelType; label: string; volume: number }[] = [
  { value: 'PROF_ADJOINT', label: 'Professeur Adjoint', volume: 20 },
  { value: 'PROF_CERTIFIE', label: 'Professeur Certifié', volume: 18 },
  { value: 'CP', label: 'Conseiller Pédagogique', volume: 14 },
  { value: 'ADMINISTRATIF', label: 'Administratif', volume: 47.5 },
];

export default function PersonnelForm({ initial, onSaved, onCancel }: Props) {
  const { user } = useAuth();
  const estAdmin = user?.role === 'admin';
  const isEdit = !!initial;
  const [form, setForm] = useState({
    nom: initial?.nom ?? '',
    prenom: initial?.prenom ?? '',
    email: initial?.email ?? '',
    grade: initial?.grade ?? '',
    type: (initial?.type ?? 'PROF_CERTIFIE') as PersonnelType,
    volumeHebdo: initial?.volumeHebdo ?? 18,
    badgeUid: initial?.badgeUid ?? '',
    matieres: (initial?.matieres ?? []).join(', '),
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const set = (k: string, v: string | number) => setForm((f) => ({ ...f, [k]: v }));

  // Quand on change le type, on propose automatiquement le volume contractuel.
  const onTypeChange = (value: PersonnelType) => {
    const t = types.find((x) => x.value === value);
    setForm((f) => ({ ...f, type: value, volumeHebdo: t ? t.volume : f.volumeHebdo }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const payload: Partial<Personnel> = {
      nom: form.nom.trim(),
      prenom: form.prenom.trim(),
      email: form.email.trim() || undefined,
      grade: form.grade.trim() || undefined,
      type: form.type,
      volumeHebdo: Number(form.volumeHebdo),
      ...(estAdmin ? { badgeUid: form.badgeUid.trim() || undefined } : {}),
      matieres: form.matieres
        .split(',')
        .map((m) => m.trim())
        .filter(Boolean),
    };
    try {
      if (isEdit && initial) await updatePersonnel(initial.id, payload);
      else await createPersonnel(payload);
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
          <label className="block text-sm font-medium text-slate-700 mb-1">Prénom *</label>
          <input className={inputCls} required value={form.prenom} onChange={(e) => set('prenom', e.target.value)} />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Nom *</label>
          <input className={inputCls} required value={form.nom} onChange={(e) => set('nom', e.target.value)} />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
        <input type="email" className={inputCls} value={form.email} onChange={(e) => set('email', e.target.value)} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Type *</label>
          <select
            className={`${inputCls} bg-white`}
            value={form.type}
            onChange={(e) => onTypeChange(e.target.value as PersonnelType)}
          >
            {types.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Volume hebdo (h)</label>
          <input
            type="number"
            step="0.5"
            min="0"
            className={inputCls}
            value={form.volumeHebdo}
            onChange={(e) => set('volumeHebdo', e.target.value)}
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Grade</label>
        <input className={inputCls} value={form.grade} onChange={(e) => set('grade', e.target.value)} placeholder="Ex. Professeur Certifié" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        {estAdmin && (
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Badge UID</label>
            <input className={inputCls} value={form.badgeUid} onChange={(e) => set('badgeUid', e.target.value)} placeholder="Ex. P1A2B3C4" />
          </div>
        )}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Matières (séparées par virgule)</label>
          <input className={inputCls} value={form.matieres} onChange={(e) => set('matieres', e.target.value)} placeholder="Maths, Physique" />
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>Annuler</Button>
        <Button type="submit" disabled={saving}>{saving ? 'Enregistrement…' : isEdit ? 'Enregistrer' : 'Créer'}</Button>
      </div>
    </form>
  );
}
