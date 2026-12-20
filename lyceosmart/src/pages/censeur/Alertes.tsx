import { useState } from 'react';
import { Bell, Search, Send, CheckCircle, Clock, AlertTriangle, Mail, Phone, RefreshCw, ShieldAlert } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../../components/ui/Table';
import { fetchAlertes, fetchEleves, verifierSeuils, renvoyerAlerte } from '../../lib/data';
import { useApiData } from '../../lib/useApiData';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

export default function Alertes() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [showNewAlertModal, setShowNewAlertModal] = useState(false);
  const { data: alertesData, loading, error, reload } = useApiData(fetchAlertes, []);
  const { data: elevesData } = useApiData(fetchEleves, []);
  const alertes = alertesData ?? [];
  const eleves = elevesData ?? [];

  const [verif, setVerif] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'info' | 'err'; text: string } | null>(null);

  // Formulaire d'alerte manuelle
  const [formEleveId, setFormEleveId] = useState('');
  const [formMessage, setFormMessage] = useState('');
  const [formSms, setFormSms] = useState(true);
  const [formEmail, setFormEmail] = useState(true);
  const [sending, setSending] = useState(false);

  const envoyerManuelle = async () => {
    const eleve = eleves.find((e) => e.id === (formEleveId || eleves[0]?.id));
    if (!eleve) { setNotice({ type: 'err', text: 'Veuillez sélectionner un élève.' }); return; }
    if (!formMessage.trim()) { setNotice({ type: 'err', text: 'Le message est requis.' }); return; }
    if (!formSms && !formEmail) { setNotice({ type: 'err', text: 'Choisissez au moins un canal.' }); return; }
    const canal = formSms && formEmail ? 'BOTH' : formSms ? 'SMS' : 'EMAIL';
    setSending(true);
    setNotice(null);
    try {
      const { createAlerte } = await import('../../lib/data');
      const res = await createAlerte({
        eleveId: eleve.id, eleveNom: `${eleve.nom} ${eleve.prenom}`,
        classe: eleve.classe, message: formMessage.trim(), canal: canal as 'SMS' | 'EMAIL' | 'BOTH',
      });
      const s = res.data.statutEnvoi;
      setNotice({
        type: s === 'ECHEC' ? 'err' : s === 'PARTIEL' ? 'info' : 'ok',
        text: s === 'ENVOYE' ? 'Alerte envoyée au parent.'
          : s === 'PARTIEL' ? 'Alerte partiellement envoyée (voir colonne Envoi).'
          : s === 'ECHEC' ? 'Échec d\u2019envoi (vérifiez la configuration SMTP/SMS).'
          : 'Alerte enregistrée.',
      });
      setShowNewAlertModal(false);
      setFormMessage(''); setFormEleveId('');
      reload();
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Échec de l\u2019envoi.' });
    } finally {
      setSending(false);
    }
  };

  // Lance le moteur de détection sur seuil d'absences.
  const lancerVerification = async () => {
    setVerif(true);
    setNotice(null);
    try {
      const res = await verifierSeuils();
      const n = res.data.crees.length;
      setNotice(
        n === 0
          ? { type: 'info', text: 'Aucun nouveau seuil d\u2019absence franchi. Aucune alerte générée.' }
          : { type: 'ok', text: `${n} alerte(s) automatique(s) générée(s) et envoyée(s) aux parents.` }
      );
      reload();
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Échec de la vérification.' });
    } finally {
      setVerif(false);
    }
  };

  const renvoyer = async (id: string) => {
    setNotice(null);
    try {
      await renvoyerAlerte(id);
      setNotice({ type: 'ok', text: 'Alerte renvoyée.' });
      reload();
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Échec du renvoi.' });
    }
  };

  if (loading) return <div className="p-6 text-slate-400">Chargement des alertes…</div>;
  if (error) return <div className="p-6 text-red-600">Erreur : {error}</div>;

  const filteredAlertes = alertes.filter((a) => {
    const matchesSearch = a.eleveNom.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = selectedStatus === 'all' ||
      (selectedStatus === 'confirmed' && a.accuseReception) ||
      (selectedStatus === 'pending' && !a.accuseReception);
    return matchesSearch && matchesStatus;
  });

  const stats = {
    total: alertes.length,
    pending: alertes.filter(a => !a.accuseReception).length,
    confirmed: alertes.filter(a => a.accuseReception).length,
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Gestion des Alertes</h1>
          <p className="text-slate-500 mt-1">Notifications aux parents et suivi des accusés de réception</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="gap-2" onClick={lancerVerification} disabled={verif}>
            <ShieldAlert size={18} className={verif ? 'animate-pulse' : ''} />
            {verif ? 'Vérification…' : 'Vérifier les absences'}
          </Button>
          <Button variant="primary" className="gap-2" onClick={() => setShowNewAlertModal(true)}>
            <Send size={18} />
            Nouvelle alerte
          </Button>
        </div>
      </div>

      {notice && (
        <div className={`flex items-start gap-2 p-3 rounded-xl text-sm border ${
          notice.type === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
          : notice.type === 'err' ? 'bg-red-50 border-red-200 text-red-700'
          : 'bg-blue-50 border-blue-200 text-blue-700'}`}>
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <span>{notice.text}</span>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-gradient-to-br from-blue-500 to-indigo-600 text-white border-0">
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-100 text-sm">Total alertes</p>
                <p className="text-3xl font-bold">{stats.total}</p>
              </div>
              <Bell size={32} className="text-blue-200" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-amber-500 to-orange-600 text-white border-0">
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-amber-100 text-sm">En attente</p>
                <p className="text-3xl font-bold">{stats.pending}</p>
              </div>
              <Clock size={32} className="text-amber-200" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-emerald-500 to-teal-600 text-white border-0">
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-emerald-100 text-sm">Confirmées</p>
                <p className="text-3xl font-bold">{stats.confirmed}</p>
              </div>
              <CheckCircle size={32} className="text-emerald-200" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Alert Thresholds */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle size={20} className="text-amber-500" />
              Seuils d'alerte configurés
            </CardTitle>
            <Button variant="ghost" size="sm">Modifier</Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
                  <span className="text-lg font-bold text-amber-600">3</span>
                </div>
                <div>
                  <p className="font-medium text-slate-800">Alerte standard</p>
                  <p className="text-sm text-slate-500">absences consécutives</p>
                </div>
              </div>
            </div>
            <div className="p-4 rounded-xl bg-red-50 border border-red-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center">
                  <span className="text-lg font-bold text-red-600">6</span>
                </div>
                <div>
                  <p className="font-medium text-slate-800">Alerte renforcée</p>
                  <p className="text-sm text-slate-500">absences dans le mois</p>
                </div>
              </div>
            </div>
            <div className="p-4 rounded-xl bg-blue-50 border border-blue-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                  <span className="text-lg font-bold text-blue-600">30</span>
                </div>
                <div>
                  <p className="font-medium text-slate-800">Délai détection</p>
                  <p className="text-sm text-slate-500">minutes après début cours</p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Filters */}
      <Card>
        <CardContent className="py-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
              <input
                type="text"
                placeholder="Rechercher par nom d'élève..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none"
              />
            </div>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-500 outline-none bg-white"
            >
              <option value="all">Tous les statuts</option>
              <option value="pending">En attente</option>
              <option value="confirmed">Confirmées</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Historique des alertes</CardTitle>
            <Badge variant="info">{filteredAlertes.length} alertes</Badge>
          </div>
        </CardHeader>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Élève</TableHead>
              <TableHead>Classe</TableHead>
              <TableHead>Message</TableHead>
              <TableHead>Canal</TableHead>
              <TableHead>Envoi</TableHead>
              <TableHead>Date d'envoi</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredAlertes.map((alerte) => (
              <TableRow key={alerte.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-red-400 to-rose-500 flex items-center justify-center text-white font-medium">
                      {alerte.eleveNom.split(' ').map(n => n[0]).join('')}
                    </div>
                    <div>
                      <p className="font-medium">{alerte.eleveNom}</p>
                      <p className="text-sm text-slate-500">{alerte.nombreAbsences} absences</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="info">{alerte.classe}</Badge>
                </TableCell>
                <TableCell>
                  <p className="max-w-xs truncate text-slate-600">{alerte.message}</p>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    {(alerte.canal === 'SMS' || alerte.canal === 'BOTH') && (
                      <span className="inline-flex items-center gap-1 text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
                        <Phone size={12} /> SMS
                      </span>
                    )}
                    {(alerte.canal === 'EMAIL' || alerte.canal === 'BOTH') && (
                      <span className="inline-flex items-center gap-1 text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded-full">
                        <Mail size={12} /> Email
                      </span>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  {(() => {
                    const s = alerte.statutEnvoi;
                    const variant = s === 'ENVOYE' ? 'success' : s === 'PARTIEL' ? 'warning' : s === 'ECHEC' ? 'danger' : 'default';
                    const label = s === 'ENVOYE' ? 'Envoyé' : s === 'PARTIEL' ? 'Partiel' : s === 'ECHEC' ? 'Échec' : 'En attente';
                    return (
                      <div className="space-y-1">
                        <Badge variant={variant}>{label}</Badge>
                        <div className="flex gap-1 text-[10px] text-slate-400">
                          {alerte.emailEnvoye && <span title="Email envoyé">✉︎</span>}
                          {alerte.smsEnvoye && <span title="SMS envoyé">✆</span>}
                          {alerte.origine === 'AUTO' && <span className="text-amber-500" title="Générée automatiquement">AUTO</span>}
                        </div>
                      </div>
                    );
                  })()}
                </TableCell>
                <TableCell>
                  <span className="text-sm">
                    {format(new Date(alerte.dateEnvoi), "dd/MM/yyyy à HH:mm", { locale: fr })}
                  </span>
                </TableCell>
                <TableCell>
                  {alerte.accuseReception ? (
                    <Badge variant="success" className="gap-1">
                      <CheckCircle size={12} /> Confirmé
                    </Badge>
                  ) : (
                    <Badge variant="warning" className="gap-1">
                      <Clock size={12} /> En attente
                    </Badge>
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="sm" className="gap-1" onClick={() => renvoyer(alerte.id)} title="Renvoyer au parent">
                      <RefreshCw size={14} /> Renvoyer
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      {/* New Alert Modal */}
      {showNewAlertModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-lg">
            <CardHeader>
              <CardTitle>Envoyer une alerte manuelle</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Élève</label>
                <select
                  value={formEleveId}
                  onChange={(e) => setFormEleveId(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-500 outline-none bg-white"
                >
                  {eleves.map(e => (
                    <option key={e.id} value={e.id}>{e.nom} {e.prenom} - {e.classe}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Message</label>
                <textarea
                  rows={3}
                  value={formMessage}
                  onChange={(e) => setFormMessage(e.target.value)}
                  placeholder="Saisissez votre message..."
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-500 outline-none resize-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Canal</label>
                <div className="flex gap-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={formSms} onChange={(e) => setFormSms(e.target.checked)} className="w-4 h-4 rounded text-emerald-600" />
                    <span className="text-sm">SMS</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={formEmail} onChange={(e) => setFormEmail(e.target.checked)} className="w-4 h-4 rounded text-emerald-600" />
                    <span className="text-sm">Email</span>
                  </label>
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <Button variant="outline" onClick={() => setShowNewAlertModal(false)}>
                  Annuler
                </Button>
                <Button variant="primary" className="gap-2" onClick={envoyerManuelle} disabled={sending}>
                  <Send size={18} />
                  {sending ? 'Envoi…' : 'Envoyer'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
