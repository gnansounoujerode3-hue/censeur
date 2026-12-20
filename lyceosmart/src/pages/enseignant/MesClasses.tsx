import { useState } from 'react';
import { Users, UserCheck, Clock, XCircle, Search, ChevronDown } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../../components/ui/Table';
import { fetchEleves } from '../../lib/data';
import { useApiData } from '../../lib/useApiData';
import { cn } from '../../utils/cn';

// Classes de l'enseignant (simulé)
const mesClasses = ['2nde A', '1ère D', 'Tle D'];

export default function MesClasses() {
  const [selectedClasse, setSelectedClasse] = useState<string>(mesClasses[0]);
  const [searchTerm, setSearchTerm] = useState('');
  const { data, loading, error } = useApiData(fetchEleves, []);
  const eleves = data ?? [];

  if (loading) return <div className="p-6 text-slate-400">Chargement des élèves…</div>;
  if (error) return <div className="p-6 text-red-600">Erreur : {error}</div>;

  // Simuler les données de présence
  const elevesClasse = eleves.filter(e => e.classe === selectedClasse).map((eleve, idx) => ({
    ...eleve,
    statut: idx % 4 === 3 ? 'ABSENT' : idx % 3 === 2 ? 'RETARD' : 'PRESENT',
    heureArrivee: idx % 4 === 3 ? null : `07:${20 + (idx * 7) % 35}`,
    absencesMois: Math.floor(Math.random() * 4),
    retardsMois: Math.floor(Math.random() * 3),
  }));

  const filteredEleves = elevesClasse.filter(e =>
    e.nom.toLowerCase().includes(searchTerm.toLowerCase()) ||
    e.prenom.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const stats = {
    total: elevesClasse.length,
    presents: elevesClasse.filter(e => e.statut === 'PRESENT').length,
    retards: elevesClasse.filter(e => e.statut === 'RETARD').length,
    absents: elevesClasse.filter(e => e.statut === 'ABSENT').length,
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Mes Classes</h1>
          <p className="text-slate-500 mt-1">Suivi des présences en temps réel</p>
        </div>
        <Button variant="primary" className="gap-2">
          <UserCheck size={18} />
          Signaler absence
        </Button>
      </div>

      {/* Class Selector */}
      <div className="flex flex-wrap gap-3">
        {mesClasses.map((classe) => (
          <button
            key={classe}
            onClick={() => setSelectedClasse(classe)}
            className={cn(
              'px-6 py-3 rounded-xl font-medium transition-all',
              selectedClasse === classe
                ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-lg'
                : 'bg-white border border-slate-200 text-slate-700 hover:border-emerald-500'
            )}
          >
            {classe}
          </button>
        ))}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-slate-50 border-slate-200">
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <Users size={24} className="text-slate-500" />
              <div>
                <p className="text-sm text-slate-500">Effectif</p>
                <p className="text-2xl font-bold text-slate-800">{stats.total}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-emerald-50 border-emerald-200">
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <UserCheck size={24} className="text-emerald-600" />
              <div>
                <p className="text-sm text-emerald-700">Présents</p>
                <p className="text-2xl font-bold text-emerald-800">{stats.presents}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-amber-50 border-amber-200">
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <Clock size={24} className="text-amber-600" />
              <div>
                <p className="text-sm text-amber-700">Retards</p>
                <p className="text-2xl font-bold text-amber-800">{stats.retards}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-red-50 border-red-200">
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <XCircle size={24} className="text-red-600" />
              <div>
                <p className="text-sm text-red-700">Absents</p>
                <p className="text-2xl font-bold text-red-800">{stats.absents}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="py-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
            <input
              type="text"
              placeholder="Rechercher un élève..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none"
            />
          </div>
        </CardContent>
      </Card>

      {/* Students Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Liste des élèves - {selectedClasse}</CardTitle>
            <Badge variant="info">{filteredEleves.length} élèves</Badge>
          </div>
        </CardHeader>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Élève</TableHead>
              <TableHead>Matricule</TableHead>
              <TableHead>Heure d'arrivée</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead>Abs. (mois)</TableHead>
              <TableHead>Ret. (mois)</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredEleves.map((eleve) => (
              <TableRow key={eleve.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      'w-10 h-10 rounded-full flex items-center justify-center text-white font-medium',
                      eleve.statut === 'PRESENT' ? 'bg-gradient-to-br from-emerald-400 to-teal-500' :
                      eleve.statut === 'RETARD' ? 'bg-gradient-to-br from-amber-400 to-orange-500' :
                      'bg-gradient-to-br from-red-400 to-rose-500'
                    )}>
                      {eleve.prenom[0]}{eleve.nom[0]}
                    </div>
                    <div>
                      <p className="font-medium">{eleve.nom} {eleve.prenom}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="font-mono text-sm">{eleve.matricule}</TableCell>
                <TableCell>
                  {eleve.heureArrivee ? (
                    <span className="font-mono">{eleve.heureArrivee}</span>
                  ) : (
                    <span className="text-slate-400">--:--</span>
                  )}
                </TableCell>
                <TableCell>
                  <Badge variant={
                    eleve.statut === 'PRESENT' ? 'success' :
                    eleve.statut === 'RETARD' ? 'warning' : 'danger'
                  }>
                    {eleve.statut === 'PRESENT' ? 'Présent' :
                     eleve.statut === 'RETARD' ? 'Retard' : 'Absent'}
                  </Badge>
                </TableCell>
                <TableCell>
                  {eleve.absencesMois > 0 ? (
                    <span className="text-red-600 font-medium">{eleve.absencesMois}</span>
                  ) : (
                    <span className="text-slate-400">0</span>
                  )}
                </TableCell>
                <TableCell>
                  {eleve.retardsMois > 0 ? (
                    <span className="text-amber-600 font-medium">{eleve.retardsMois}</span>
                  ) : (
                    <span className="text-slate-400">0</span>
                  )}
                </TableCell>
                <TableCell>
                  <Button variant="ghost" size="sm" className="gap-1">
                    Détails <ChevronDown size={14} />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
