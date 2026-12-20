// Paramètres système (admin) : seuils d'alerte, canal, heure limite de pointage.
import { useState } from 'react';
import { SlidersHorizontal, Save, AlertCircle, CheckCircle } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { fetchParametres, updateParametres } from '../../lib/data';
import { useApiData } from '../../lib/useApiData';

export default function Parametres() {
  const { data, loading, error, reload } = useApiData(fetchParametres, []);
  const [seuils, setSeuils] = useState('');
  const [canal, setCanal] = useState('BOTH');
  const [heure, setHeure] = useState('07:45');
  const [init, setInit] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ t: 'ok' | 'err'; m: string } | null>(null);

  // Initialise le formulaire une fois les données chargées.
  if (data && !init) {
    setSeuils(data.seuils.join(', '));
    setCanal(data.canal);
    setHeure(data.heureLimite);
    setInit(true);
  }

  if (loading) return <div className="p-6 text-slate-400">Chargement des paramètres…</div>;
  if (error) return <div className="p-6 text-red-600">Erreur : {error}</div>;

  const save = async () => {
    setSaving(true);
    setNotice(null);
    try {
      await updateParametres({ seuils, canal, heureLimite: heure });
      setNotice({ t: 'ok', m: 'Paramètres enregistrés.' });
      reload();
    } catch (e) {
      setNotice({ t: 'err', m: e instanceof Error ? e.message : 'Échec.' });
    } finally {
      setSaving(false);
    }
  };

  const input = 'w-full px-3 py-2 rounded-lg border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none';

  return (
    <div className="p-6 space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <SlidersHorizontal className="text-emerald-600" /> Paramètres d'alerte
        </h1>
        <p className="text-slate-500 mt-1">Seuils d'absence, canal de notification et heure limite de pointage.</p>
      </div>

      {notice && (
        <div className={`flex items-start gap-2 p-3 rounded-xl text-sm border ${
          notice.t === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-red-50 border-red-200 text-red-700'}`}>
          {notice.t === 'ok' ? <CheckCircle size={18} /> : <AlertCircle size={18} />}<span>{notice.m}</span>
        </div>
      )}

      <Card>
        <CardHeader><CardTitle>Configuration</CardTitle></CardHeader>
        <CardContent className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Seuils d'absences (séparés par des virgules)</label>
            <input className={input} value={seuils} onChange={(e) => setSeuils(e.target.value)} placeholder="3, 6, 10" />
            <p className="text-xs text-slate-500 mt-1">Une alerte est envoyée au parent à chaque seuil atteint.</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Canal de notification</label>
            <select className={`${input} bg-white`} value={canal} onChange={(e) => setCanal(e.target.value)}>
              <option value="BOTH">Email + SMS</option>
              <option value="EMAIL">Email uniquement</option>
              <option value="SMS">SMS uniquement</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Heure limite d'arrivée (au-delà = retard)</label>
            <input type="time" className={input} value={heure} onChange={(e) => setHeure(e.target.value)} />
          </div>
          <Button onClick={save} disabled={saving} className="gap-2">
            <Save size={18} /> {saving ? 'Enregistrement…' : 'Enregistrer'}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
