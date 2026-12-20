// Gestion des élèves (CRUD) — réservée au censeur.
import { useState } from 'react';
import { GraduationCap, Plus, Pencil, Trash2, Search } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../../components/ui/Table';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { fetchEleves, fetchClasses, deleteEleve } from '../../lib/data';
import { useApiData } from '../../lib/useApiData';
import { useAuth } from '../../auth/AuthContext';
import EleveForm from './EleveForm';
import type { Eleve } from '../../types';

export default function Eleves() {
  const { user } = useAuth();
  const estAdmin = user?.role === 'admin';   // seul l'admin voit/gère les badges
  const { data, loading, error, reload } = useApiData(fetchEleves, []);
  const { data: classesData } = useApiData(fetchClasses, []);
  const eleves = data ?? [];
  const classes = classesData ?? [];

  const [search, setSearch] = useState('');
  const [classeFilter, setClasseFilter] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Eleve | null>(null);
  const [toDelete, setToDelete] = useState<Eleve | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const openCreate = () => { setEditing(null); setFormOpen(true); };
  const openEdit = (e: Eleve) => { setEditing(e); setFormOpen(true); };
  const onSaved = () => { setFormOpen(false); setEditing(null); reload(); };
  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteEleve(toDelete.id);
      setToDelete(null);
      reload();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Suppression impossible.');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <div className="p-6 text-slate-400">Chargement des élèves…</div>;
  if (error) return <div className="p-6 text-red-600">Erreur : {error}</div>;

  const filtered = eleves.filter((e) => {
    const s = search.toLowerCase();
    const matchSearch =
      e.nom.toLowerCase().includes(s) ||
      e.prenom.toLowerCase().includes(s) ||
      e.matricule.toLowerCase().includes(s);
    const matchClasse = classeFilter === 'all' || e.classe === classeFilter;
    return matchSearch && matchClasse;
  });

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <GraduationCap className="text-emerald-600" /> Gestion des élèves
          </h1>
          <p className="text-slate-500 mt-1">Créer, modifier et supprimer les fiches élèves.</p>
        </div>
        <Button variant="primary" className="gap-2" onClick={openCreate}>
          <Plus size={18} /> Nouvel élève
        </Button>
      </div>

      <Card>
        <CardContent className="py-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
              <input
                type="text"
                placeholder="Rechercher (nom, prénom, matricule)…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none"
              />
            </div>
            <select
              value={classeFilter}
              onChange={(e) => setClasseFilter(e.target.value)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-500 outline-none bg-white"
            >
              <option value="all">Toutes les classes</option>
              {classes.map((c) => (
                <option key={c.id} value={c.nom}>{c.nom}</option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Liste des élèves</CardTitle>
            <Badge variant="info">{filtered.length} élèves</Badge>
          </div>
        </CardHeader>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Élève</TableHead>
              <TableHead>Matricule</TableHead>
              <TableHead>Classe</TableHead>
              <TableHead>Parent</TableHead>
              {estAdmin && <TableHead>Badge</TableHead>}
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((e) => (
              <TableRow key={e.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-white font-medium">
                      {e.prenom[0]}{e.nom[0]}
                    </div>
                    <span className="font-medium">{e.nom} {e.prenom}</span>
                  </div>
                </TableCell>
                <TableCell className="font-mono text-sm">{e.matricule}</TableCell>
                <TableCell><Badge variant="default">{e.classe}</Badge></TableCell>
                <TableCell>
                  <div className="text-sm">
                    <p className="text-slate-700">{e.contactParent?.nomParent || '—'}</p>
                    <p className="text-slate-400">{e.contactParent?.telephone}</p>
                  </div>
                </TableCell>
                {estAdmin && <TableCell className="font-mono text-xs text-slate-500">{e.badgeUid || '—'}</TableCell>}
                <TableCell>
                  <div className="flex items-center gap-1">
                    <button onClick={() => openEdit(e)} className="p-2 rounded-lg hover:bg-slate-100 text-slate-600" title="Modifier">
                      <Pencil size={16} />
                    </button>
                    <button onClick={() => setToDelete(e)} className="p-2 rounded-lg hover:bg-red-50 text-red-500" title="Supprimer">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell className="text-center text-slate-400 py-8">Aucun élève trouvé.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      <Modal
        open={formOpen}
        title={editing ? 'Modifier l\u2019élève' : 'Nouvel élève'}
        onClose={() => setFormOpen(false)}
      >
        <EleveForm initial={editing} classes={classes} onSaved={onSaved} onCancel={() => setFormOpen(false)} />
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        message={
          deleteError
            ? deleteError
            : `Voulez-vous vraiment supprimer ${toDelete?.prenom} ${toDelete?.nom} (${toDelete?.matricule}) ? Cette action est irréversible.`
        }
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => { setToDelete(null); setDeleteError(null); }}
      />
    </div>
  );
}
