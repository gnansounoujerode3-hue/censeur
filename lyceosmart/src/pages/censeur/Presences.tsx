import { useState } from 'react';
import { Search, Download, Calendar, UserCheck, Clock, XCircle, CheckCircle } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../../components/ui/Table';
import { fetchEleves, fetchClasses, fetchPresences } from '../../lib/data';
import { useApiData } from '../../lib/useApiData';
import type { Eleve } from '../../types';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

// Construit les lignes de présence pour l'affichage à partir des élèves.
const generatePresenceData = (eleves: Eleve[]) => {
  const statuses = ['PRESENT', 'RETARD', 'ABSENT'] as const;
  return eleves.map((eleve, idx) => ({
    id: `pres-${idx}`,
    eleve,
    date: new Date(),
    heureArrivee: idx % 4 === 3 ? null : `07:${20 + (idx * 5) % 40}`,
    statut: statuses[idx % 3],
    pointage: idx % 4 !== 3,
  }));
};

export default function Presences() {
  const [selectedClasse, setSelectedClasse] = useState<string>('all');
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const { data: eleves, loading, error } = useApiData(fetchEleves, []);
  const { data: classes } = useApiData(fetchClasses, []);
  const { data: presencesData } = useApiData(() => fetchPresences(), []);

  if (loading) return <div className="p-6 text-slate-400">Chargement des présences…</div>;
  if (error) return <div className="p-6 text-red-600">Erreur : {error}</div>;

  const presenceData = generatePresenceData(eleves ?? []);
  const classesList = classes ?? [];
  const presencesRecentes = presencesData ?? [];

  const filteredData = presenceData.filter((item) => {
    const matchesClasse = selectedClasse === 'all' || item.eleve.classe === selectedClasse;
    const matchesSearch = item.eleve.nom.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.eleve.prenom.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = selectedStatus === 'all' || item.statut === selectedStatus;
    return matchesClasse && matchesSearch && matchesStatus;
  });

  const stats = {
    presents: presenceData.filter(p => p.statut === 'PRESENT').length,
    retards: presenceData.filter(p => p.statut === 'RETARD').length,
    absents: presenceData.filter(p => p.statut === 'ABSENT').length,
    total: presenceData.length,
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Gestion des Présences</h1>
          <p className="text-slate-500 mt-1">
            {format(new Date(selectedDate), "EEEE d MMMM yyyy", { locale: fr })}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="gap-2">
            <Download size={18} />
            Exporter
          </Button>
          <Button variant="primary" className="gap-2">
            <Calendar size={18} />
            Rapport
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-emerald-500 to-teal-600 text-white border-0">
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-emerald-100 text-sm">Présents</p>
                <p className="text-3xl font-bold">{stats.presents}</p>
              </div>
              <CheckCircle size={32} className="text-emerald-200" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-amber-500 to-orange-600 text-white border-0">
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-amber-100 text-sm">Retards</p>
                <p className="text-3xl font-bold">{stats.retards}</p>
              </div>
              <Clock size={32} className="text-amber-200" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-red-500 to-rose-600 text-white border-0">
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-red-100 text-sm">Absents</p>
                <p className="text-3xl font-bold">{stats.absents}</p>
              </div>
              <XCircle size={32} className="text-red-200" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-slate-600 to-slate-700 text-white border-0">
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-300 text-sm">Total</p>
                <p className="text-3xl font-bold">{stats.total}</p>
              </div>
              <UserCheck size={32} className="text-slate-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="py-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
              <input
                type="text"
                placeholder="Rechercher un élève..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none"
              />
            </div>
            <div className="flex gap-3">
              <select
                value={selectedClasse}
                onChange={(e) => setSelectedClasse(e.target.value)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-500 outline-none bg-white"
              >
                <option value="all">Toutes les classes</option>
                {classesList.map((c) => (
                  <option key={c.id} value={c.nom}>{c.nom}</option>
                ))}
              </select>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-500 outline-none bg-white"
              >
                <option value="all">Tous les statuts</option>
                <option value="PRESENT">Présent</option>
                <option value="RETARD">Retard</option>
                <option value="ABSENT">Absent</option>
              </select>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-500 outline-none bg-white"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Liste des présences</CardTitle>
            <Badge variant="info">{filteredData.length} résultats</Badge>
          </div>
        </CardHeader>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Matricule</TableHead>
              <TableHead>Élève</TableHead>
              <TableHead>Classe</TableHead>
              <TableHead>Heure d'arrivée</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead>Pointage RFID</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredData.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="font-mono text-sm">{item.eleve.matricule}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-white text-sm font-medium">
                      {item.eleve.prenom[0]}{item.eleve.nom[0]}
                    </div>
                    <div>
                      <p className="font-medium">{item.eleve.nom} {item.eleve.prenom}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="info">{item.eleve.classe}</Badge>
                </TableCell>
                <TableCell>
                  {item.heureArrivee ? (
                    <span className="font-mono">{item.heureArrivee}</span>
                  ) : (
                    <span className="text-slate-400">--:--</span>
                  )}
                </TableCell>
                <TableCell>
                  <Badge variant={
                    item.statut === 'PRESENT' ? 'success' :
                    item.statut === 'RETARD' ? 'warning' : 'danger'
                  }>
                    {item.statut === 'PRESENT' ? 'Présent' :
                     item.statut === 'RETARD' ? 'Retard' : 'Absent'}
                  </Badge>
                </TableCell>
                <TableCell>
                  {item.pointage ? (
                    <span className="inline-flex items-center gap-1 text-emerald-600">
                      <CheckCircle size={16} /> RFID
                    </span>
                  ) : (
                    <span className="text-slate-400">Non pointé</span>
                  )}
                </TableCell>
                <TableCell>
                  <Button variant="ghost" size="sm">
                    Détails
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      {/* Recent Activity Timeline */}
      <Card>
        <CardHeader>
          <CardTitle>Pointages en temps réel</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {presencesRecentes.map((presence, idx) => (
              <div key={presence.id} className="flex items-start gap-4">
                <div className="relative">
                  <div className={`w-3 h-3 rounded-full mt-1.5 ${
                    presence.statut === 'PRESENT' ? 'bg-emerald-500' :
                    presence.statut === 'RETARD' ? 'bg-amber-500' : 'bg-red-500'
                  }`} />
                  {idx < presencesRecentes.length - 1 && (
                    <div className="absolute top-4 left-1.5 w-px h-8 bg-slate-200" />
                  )}
                </div>
                <div className="flex-1 flex items-center justify-between pb-4">
                  <div>
                    <p className="font-medium text-slate-800">{presence.utilisateurNom}</p>
                    <p className="text-sm text-slate-500">
                      {presence.type === 'ARRIVEE' ? 'Arrivée à' : 'Départ de'} {presence.pointAccesNom}
                    </p>
                  </div>
                  <div className="text-right">
                    <Badge variant={
                      presence.statut === 'PRESENT' ? 'success' :
                      presence.statut === 'RETARD' ? 'warning' : 'danger'
                    }>
                      {presence.statut}
                    </Badge>
                    <p className="text-xs text-slate-400 mt-1">
                      {format(new Date(presence.dateHeure), 'HH:mm:ss')}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
