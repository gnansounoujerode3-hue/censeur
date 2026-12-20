import { useState } from 'react';
import { Plus, Download, Printer, ChevronLeft, ChevronRight, Edit2 } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { fetchEmploiTemps, fetchClasses, fetchPersonnel } from '../../lib/data';
import { useApiData } from '../../lib/useApiData';
import { cn } from '../../utils/cn';

const jours = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const heures = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'];

const matiereColors: Record<string, string> = {
  'Mathématiques': 'bg-blue-100 border-blue-300 text-blue-800',
  'Français': 'bg-rose-100 border-rose-300 text-rose-800',
  'Anglais': 'bg-purple-100 border-purple-300 text-purple-800',
  'Physique-Chimie': 'bg-emerald-100 border-emerald-300 text-emerald-800',
  'Histoire-Géo': 'bg-amber-100 border-amber-300 text-amber-800',
  'Philosophie': 'bg-indigo-100 border-indigo-300 text-indigo-800',
};

export default function EmploiTemps() {
  const [selectedClasse, setSelectedClasse] = useState<string>('1');
  const [viewMode, setViewMode] = useState<'classe' | 'enseignant'>('classe');
  const [selectedEnseignant, setSelectedEnseignant] = useState<string>('1');
  const { data: edtData, loading, error } = useApiData(fetchEmploiTemps, []);
  const { data: classesData } = useApiData(fetchClasses, []);
  const { data: personnelData } = useApiData(fetchPersonnel, []);

  if (loading) return <div className="p-6 text-slate-400">Chargement de l'emploi du temps…</div>;
  if (error) return <div className="p-6 text-red-600">Erreur : {error}</div>;

  const emploiDuTemps = edtData ?? [];
  const classes = classesData ?? [];
  const personnel = personnelData ?? [];

  const currentClasse = classes.find(c => c.id === selectedClasse);

  const getCoursForSlot = (jour: string, heure: string) => {
    if (viewMode === 'classe') {
      return emploiDuTemps.filter(
        e => e.classeId === selectedClasse && e.jour === jour && e.heureDebut <= heure && e.heureFin > heure
      );
    } else {
      return emploiDuTemps.filter(
        e => e.enseignantId === selectedEnseignant && e.jour === jour && e.heureDebut <= heure && e.heureFin > heure
      );
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Emplois du Temps</h1>
          <p className="text-slate-500 mt-1">Gestion et visualisation des plannings</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="gap-2">
            <Printer size={18} />
            Imprimer
          </Button>
          <Button variant="outline" className="gap-2">
            <Download size={18} />
            Exporter PDF
          </Button>
          <Button variant="primary" className="gap-2">
            <Plus size={18} />
            Nouveau créneau
          </Button>
        </div>
      </div>

      {/* View Selector */}
      <Card>
        <CardContent className="py-4">
          <div className="flex flex-col md:flex-row gap-4 items-start md:items-center">
            <div className="flex rounded-xl bg-slate-100 p-1">
              <button
                onClick={() => setViewMode('classe')}
                className={cn(
                  'px-4 py-2 rounded-lg font-medium transition-all',
                  viewMode === 'classe' ? 'bg-white shadow text-emerald-600' : 'text-slate-600'
                )}
              >
                Par classe
              </button>
              <button
                onClick={() => setViewMode('enseignant')}
                className={cn(
                  'px-4 py-2 rounded-lg font-medium transition-all',
                  viewMode === 'enseignant' ? 'bg-white shadow text-emerald-600' : 'text-slate-600'
                )}
              >
                Par enseignant
              </button>
            </div>

            {viewMode === 'classe' ? (
              <div className="flex items-center gap-2">
                <span className="text-slate-500">Classe :</span>
                <select
                  value={selectedClasse}
                  onChange={(e) => setSelectedClasse(e.target.value)}
                  className="px-4 py-2 rounded-xl border border-slate-200 focus:border-emerald-500 outline-none bg-white font-medium"
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>{c.nom}</option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-slate-500">Enseignant :</span>
                <select
                  value={selectedEnseignant}
                  onChange={(e) => setSelectedEnseignant(e.target.value)}
                  className="px-4 py-2 rounded-xl border border-slate-200 focus:border-emerald-500 outline-none bg-white font-medium"
                >
                  {personnel.filter(p => p.type !== 'ADMINISTRATIF').map((p) => (
                    <option key={p.id} value={p.id}>{p.nom} {p.prenom}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Calendar Grid */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>
              {viewMode === 'classe'
                ? `Emploi du temps - ${currentClasse?.nom || ''}`
                : `Emploi du temps - ${personnel.find(p => p.id === selectedEnseignant)?.nom || ''}`
              }
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm">
                <ChevronLeft size={18} />
              </Button>
              <span className="text-sm font-medium text-slate-600">Semaine actuelle</span>
              <Button variant="ghost" size="sm">
                <ChevronRight size={18} />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <div className="min-w-[900px]">
            {/* Header row */}
            <div className="grid grid-cols-7 border-b border-slate-200">
              <div className="p-3 bg-slate-50 text-center text-sm font-semibold text-slate-600 border-r border-slate-200">
                Heures
              </div>
              {jours.map((jour) => (
                <div key={jour} className="p-3 bg-slate-50 text-center text-sm font-semibold text-slate-600 border-r border-slate-200 last:border-r-0">
                  {jour}
                </div>
              ))}
            </div>

            {/* Time slots */}
            {heures.map((heure, idx) => (
              <div key={heure} className={cn(
                'grid grid-cols-7 border-b border-slate-100 min-h-[60px]',
                idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'
              )}>
                <div className="p-2 text-center text-sm text-slate-500 border-r border-slate-200 flex items-center justify-center">
                  {heure}
                </div>
                {jours.map((jour) => {
                  const cours = getCoursForSlot(jour, heure);
                  return (
                    <div key={`${jour}-${heure}`} className="p-1 border-r border-slate-100 last:border-r-0">
                      {cours.map((c) => (
                        <div
                          key={c.id}
                          className={cn(
                            'p-2 rounded-lg border text-xs h-full cursor-pointer hover:shadow-md transition-shadow group',
                            matiereColors[c.matiere] || 'bg-slate-100 border-slate-300 text-slate-800'
                          )}
                        >
                          <div className="flex items-start justify-between">
                            <div>
                              <p className="font-semibold">{c.matiere}</p>
                              <p className="opacity-75 mt-0.5">
                                {viewMode === 'classe' ? c.enseignantNom : c.classeNom}
                              </p>
                              <p className="opacity-60 text-[10px] mt-1">{c.salle}</p>
                            </div>
                            <button className="opacity-0 group-hover:opacity-100 transition-opacity">
                              <Edit2 size={12} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Legend */}
      <Card>
        <CardContent className="py-4">
          <h4 className="font-medium text-slate-800 mb-3">Légende des matières</h4>
          <div className="flex flex-wrap gap-3">
            {Object.entries(matiereColors).map(([matiere, color]) => (
              <div key={matiere} className={cn('px-3 py-1.5 rounded-lg border text-sm font-medium', color)}>
                {matiere}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card hover>
          <CardContent className="py-4">
            <h4 className="text-sm text-slate-500">Cours cette semaine</h4>
            <p className="text-2xl font-bold text-slate-800 mt-1">
              {viewMode === 'classe'
                ? emploiDuTemps.filter(e => e.classeId === selectedClasse).length
                : emploiDuTemps.filter(e => e.enseignantId === selectedEnseignant).length
              }
            </p>
          </CardContent>
        </Card>
        <Card hover>
          <CardContent className="py-4">
            <h4 className="text-sm text-slate-500">Heures de cours</h4>
            <p className="text-2xl font-bold text-slate-800 mt-1">
              {viewMode === 'classe'
                ? emploiDuTemps.filter(e => e.classeId === selectedClasse).length * 2
                : emploiDuTemps.filter(e => e.enseignantId === selectedEnseignant).length * 2
              }h
            </p>
          </CardContent>
        </Card>
        <Card hover>
          <CardContent className="py-4">
            <h4 className="text-sm text-slate-500">Matières différentes</h4>
            <p className="text-2xl font-bold text-slate-800 mt-1">
              {new Set(
                viewMode === 'classe'
                  ? emploiDuTemps.filter(e => e.classeId === selectedClasse).map(e => e.matiere)
                  : emploiDuTemps.filter(e => e.enseignantId === selectedEnseignant).map(e => e.matiere)
              ).size}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
