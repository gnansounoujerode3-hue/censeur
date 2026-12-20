import { useEffect, useState } from 'react';
import { CheckCircle, CreditCard, Radio, Search, XCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { fetchEleves, fetchPersonnel, fetchDernierScan, assignerBadge, activerCaptureBadge, desactiverCaptureBadge } from '../../lib/data';

type PType = 'eleve' | 'personnel';
interface Personne { id: string; nom: string; prenom: string; badgeUid?: string; }

export default function Enrolement() {
  const [type, setType] = useState<PType>('eleve');
  const [personnes, setPersonnes] = useState<Personne[]>([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Personne | null>(null);
  const [badge, setBadge] = useState('');
  const [ecoute, setEcoute] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setSelected(null);
    const load = type === 'eleve' ? fetchEleves() : fetchPersonnel();
    load.then((rows) => setPersonnes(rows.map((r) => ({ id: r.id, nom: r.nom, prenom: r.prenom, badgeUid: r.badgeUid }))))
      .catch(() => setPersonnes([]));
  }, [type]);

  useEffect(() => {
    if (!ecoute || !selected) return;
    let stopped = false;
    activerCaptureBadge().catch((cause) => {
      if (!stopped) setNotice({ kind: 'err', text: cause instanceof Error ? cause.message : 'Impossible d’activer le lecteur.' });
    });
    const timer = setInterval(async () => {
      try {
        const scan = await fetchDernierScan();
        if (scan?.badgeUid && !stopped) {
          stopped = true;
          setEcoute(false);
          setSaving(true);
          try {
            await assignerBadge(type, selected.id, scan.badgeUid);
            setBadge(scan.badgeUid);
            setPersonnes((all) => all.map((person) => person.id === selected.id ? { ...person, badgeUid: scan.badgeUid } : person));
            setSelected((person) => person ? { ...person, badgeUid: scan.badgeUid } : person);
            setNotice({ kind: 'ok', text: `Badge ${scan.badgeUid} attribué à ${selected.prenom} ${selected.nom}.` });
          } catch (cause) {
            setNotice({ kind: 'err', text: cause instanceof Error ? cause.message : 'Attribution du badge impossible.' });
          } finally {
            setSaving(false);
          }
        }
      } catch { /* le prochain cycle réessaiera */ }
    }, 1200);
    return () => {
      stopped = true;
      clearInterval(timer);
      desactiverCaptureBadge().catch(() => {});
    };
  }, [ecoute, selected, type]);

  const filtered = personnes.filter((person) => `${person.nom} ${person.prenom}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-800"><CreditCard className="text-emerald-600" /> Attribution des badges RFID</h1>
        <p className="mt-1 text-slate-500">Associez un badge à chaque élève ou membre du personnel pour le pointage en classe.</p>
      </div>

      {notice && (
        <div className={`flex items-center gap-2 rounded-xl border p-3 text-sm ${notice.kind === 'ok' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-red-200 bg-red-50 text-red-700'}`}>
          {notice.kind === 'ok' ? <CheckCircle size={18} /> : <XCircle size={18} />}{notice.text}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(320px,0.9fr)]">
        <Card>
          <CardHeader><CardTitle>1. Choisir la personne</CardTitle></CardHeader>
          <CardContent>
            <div className="mb-3 flex rounded-xl bg-slate-100 p-1">
              {(['eleve', 'personnel'] as PType[]).map((value) => (
                <button key={value} onClick={() => setType(value)} className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium ${type === value ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600'}`}>
                  {value === 'eleve' ? 'Élèves' : 'Personnel'}
                </button>
              ))}
            </div>
            <div className="relative mb-3">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input className="w-full rounded-lg border border-slate-200 py-2 pl-10 pr-3 outline-none focus:border-emerald-500" placeholder="Rechercher une personne…" value={search} onChange={(event) => setSearch(event.target.value)} />
            </div>
            <div className="max-h-[420px] divide-y divide-slate-100 overflow-y-auto">
              {filtered.map((person) => (
                <button key={person.id} onClick={() => { setSelected(person); setBadge(person.badgeUid || ''); setNotice(null); }} className={`flex w-full items-center justify-between px-3 py-3 text-left hover:bg-slate-50 ${selected?.id === person.id ? 'bg-emerald-50' : ''}`}>
                  <span className="text-sm font-medium text-slate-800">{person.nom} {person.prenom}</span>
                  <span className={`text-xs ${person.badgeUid ? 'text-emerald-700' : 'text-slate-400'}`}>{person.badgeUid ? 'Badge attribué' : 'Sans badge'}</span>
                </button>
              ))}
              {filtered.length === 0 && <p className="py-8 text-center text-sm text-slate-400">Aucun résultat.</p>}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Radio size={18} className="text-emerald-600" /> 2. Scanner le badge</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {!selected ? <p className="text-sm text-slate-500">Sélectionnez d’abord une personne dans la liste.</p> : (
              <>
                <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">Personne sélectionnée : <strong className="text-slate-800">{selected.nom} {selected.prenom}</strong></div>
                <div className="rounded-xl border border-slate-200 p-4">
                  <p className="mb-2 text-sm font-medium text-slate-700">Badge associé</p>
                  <p className="font-mono text-lg text-slate-800">{badge || 'Aucun badge'}</p>
                </div>
                <Button className="w-full justify-center" disabled={saving || ecoute} onClick={() => { setNotice(null); setEcoute(true); }}>
                  <Radio size={17} /> {ecoute ? 'En attente du badge…' : 'Scanner un nouveau badge'}
                </Button>
                {ecoute && <Button variant="outline" className="w-full justify-center" onClick={() => setEcoute(false)}>Annuler le scan</Button>}
                <p className="text-xs leading-relaxed text-slate-500">Présentez le badge sur un lecteur RFID relié au serveur. Son UID sera automatiquement associé à cette personne. Les bornes RFID sont destinées aux classes.</p>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
