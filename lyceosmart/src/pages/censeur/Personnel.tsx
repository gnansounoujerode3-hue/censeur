import { useState } from 'react';
import { Search, Clock, CheckCircle, AlertCircle, BarChart3, Plus, Pencil, Trash2 } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../../components/ui/Table';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { fetchPonctualitePersonnel, deletePersonnel } from '../../lib/data';
import { useApiData } from '../../lib/useApiData';
import PersonnelForm from './PersonnelForm';
import type { Personnel as PersonnelT } from '../../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const typeLabels: Record<string, string> = {
  PROF_ADJOINT: 'Prof. Adjoint',
  PROF_CERTIFIE: 'Prof. Certifié',
  CP: 'Conseiller Péd.',
  ADMINISTRATIF: 'Administratif',
};

export default function Personnel() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState<string>('all');
  const { data, loading, error, reload } = useApiData(fetchPonctualitePersonnel, []);
  const ponctualitePersonnel = data ?? [];

  // États CRUD
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<PersonnelT | null>(null);
  const [toDelete, setToDelete] = useState<PersonnelT | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const openCreate = () => { setEditing(null); setFormOpen(true); };
  const openEdit = (p: PersonnelT) => { setEditing(p); setFormOpen(true); };
  const onSaved = () => { setFormOpen(false); setEditing(null); reload(); };
  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deletePersonnel(toDelete.id);
      setToDelete(null);
      reload();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Suppression impossible.');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <div className="p-6 text-slate-400">Chargement du personnel…</div>;
  if (error) return <div className="p-6 text-red-600">Erreur : {error}</div>;

  const filteredPersonnel = ponctualitePersonnel.filter((p) => {
    const matchesSearch = p.nom.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.prenom.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = selectedType === 'all' || p.type === selectedType;
    return matchesSearch && matchesType;
  });

  const chartData = ponctualitePersonnel.slice(0, 6).map(p => ({
    nom: `${p.prenom.charAt(0)}. ${p.nom}`,
    obligatoire: p.volumeHebdo,
    effectuees: p.heuresEffectuees,
  }));

  const stats = {
    presents: ponctualitePersonnel.filter(p => p.absences === 0).length,
    retards: ponctualitePersonnel.reduce((acc, p) => acc + p.retards, 0),
    absences: ponctualitePersonnel.reduce((acc, p) => acc + p.absences, 0),
    total: ponctualitePersonnel.length,
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Suivi du Personnel</h1>
          <p className="text-slate-500 mt-1">Ponctualité et volume horaire hebdomadaire</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="primary" className="gap-2" onClick={openCreate}>
            <Plus size={18} />
            Nouveau personnel
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card hover>
          <CardContent className="py-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center">
                <CheckCircle size={24} className="text-emerald-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Présents</p>
                <p className="text-2xl font-bold text-slate-800">{stats.presents}/{stats.total}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card hover>
          <CardContent className="py-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center">
                <Clock size={24} className="text-amber-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Retards (semaine)</p>
                <p className="text-2xl font-bold text-slate-800">{stats.retards}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card hover>
          <CardContent className="py-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-red-100 flex items-center justify-center">
                <AlertCircle size={24} className="text-red-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Absences (semaine)</p>
                <p className="text-2xl font-bold text-slate-800">{stats.absences}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card hover>
          <CardContent className="py-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
                <BarChart3 size={24} className="text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Taux ponctualité</p>
                <p className="text-2xl font-bold text-slate-800">87%</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Volume horaire hebdomadaire</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" stroke="#64748b" />
                <YAxis dataKey="nom" type="category" stroke="#64748b" width={120} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'white',
                    border: '1px solid #e2e8f0',
                    borderRadius: '12px'
                  }}
                />
                <Bar dataKey="obligatoire" fill="#94a3b8" name="Heures obligatoires" radius={[0, 4, 4, 0]} />
                <Bar dataKey="effectuees" fill="#10b981" name="Heures effectuées" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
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
                placeholder="Rechercher un membre du personnel..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none"
              />
            </div>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-500 outline-none bg-white"
            >
              <option value="all">Tous les types</option>
              <option value="PROF_ADJOINT">Professeur Adjoint (20h)</option>
              <option value="PROF_CERTIFIE">Professeur Certifié (18h)</option>
              <option value="CP">Conseiller Pédagogique (14h)</option>
              <option value="ADMINISTRATIF">Administratif (47.5h)</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Relevé de ponctualité</CardTitle>
            <Badge variant="info">{filteredPersonnel.length} personnes</Badge>
          </div>
        </CardHeader>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Personnel</TableHead>
              <TableHead>Grade</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Vol. obligatoire</TableHead>
              <TableHead>Heures effectuées</TableHead>
              <TableHead>Écart</TableHead>
              <TableHead>Retards</TableHead>
              <TableHead>Absences</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredPersonnel.map((person) => {
              const ecart = person.heuresEffectuees - person.volumeHebdo;
              return (
                <TableRow key={person.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center text-white font-medium">
                        {person.prenom[0]}{person.nom[0]}
                      </div>
                      <div>
                        <p className="font-medium">{person.nom} {person.prenom}</p>
                        <p className="text-sm text-slate-500">{person.email}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{person.grade}</TableCell>
                  <TableCell>
                    <Badge variant="info">{typeLabels[person.type]}</Badge>
                  </TableCell>
                  <TableCell className="font-mono">{person.volumeHebdo}h</TableCell>
                  <TableCell className="font-mono font-medium">{person.heuresEffectuees}h</TableCell>
                  <TableCell>
                    <span className={`font-mono font-medium ${ecart >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                      {ecart >= 0 ? '+' : ''}{ecart}h
                    </span>
                  </TableCell>
                  <TableCell>
                    {person.retards > 0 ? (
                      <Badge variant="warning">{person.retards}</Badge>
                    ) : (
                      <span className="text-slate-400">0</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {person.absences > 0 ? (
                      <Badge variant="danger">{person.absences}</Badge>
                    ) : (
                      <span className="text-slate-400">0</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {ecart >= 0 && person.absences === 0 ? (
                      <Badge variant="success">Conforme</Badge>
                    ) : ecart < -2 || person.absences > 0 ? (
                      <Badge variant="danger">À surveiller</Badge>
                    ) : (
                      <Badge variant="warning">Attention</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openEdit(person)}
                        className="p-2 rounded-lg hover:bg-slate-100 text-slate-600"
                        title="Modifier"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        onClick={() => setToDelete(person)}
                        className="p-2 rounded-lg hover:bg-red-50 text-red-500"
                        title="Supprimer"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>

      {/* Legend */}
      <Card>
        <CardContent className="py-4">
          <h4 className="font-medium text-slate-800 mb-3">Légende des volumes horaires contractuels</h4>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-blue-500" />
              <span className="text-sm text-slate-600">Prof. Adjoint : 20h/semaine</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-emerald-500" />
              <span className="text-sm text-slate-600">Prof. Certifié : 18h/semaine</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-purple-500" />
              <span className="text-sm text-slate-600">Conseiller Péd. : 14h/semaine</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-amber-500" />
              <span className="text-sm text-slate-600">Administratif : 8h-17h30 (47.5h)</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Modale création / édition */}
      <Modal
        open={formOpen}
        title={editing ? 'Modifier le personnel' : 'Nouveau personnel'}
        onClose={() => setFormOpen(false)}
      >
        <PersonnelForm initial={editing} onSaved={onSaved} onCancel={() => setFormOpen(false)} />
      </Modal>

      {/* Confirmation suppression */}
      <ConfirmDialog
        open={!!toDelete}
        message={
          deleteError
            ? deleteError
            : `Voulez-vous vraiment supprimer ${toDelete?.prenom} ${toDelete?.nom} ? Cette action est irréversible.`
        }
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => { setToDelete(null); setDeleteError(null); }}
      />
    </div>
  );
}
