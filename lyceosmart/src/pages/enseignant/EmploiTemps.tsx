import { Calendar, Clock, MapPin, Users } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { fetchEmploiTemps } from '../../lib/data';
import { useApiData } from '../../lib/useApiData';
import { cn } from '../../utils/cn';

const jours = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'];

const matiereColors: Record<string, string> = {
  'Mathématiques': 'from-blue-500 to-indigo-600',
};

export default function EnseignantEmploiTemps() {
  // Récupère l'emploi du temps de l'enseignant (id 1 pour la démo) depuis l'API.
  const { data, loading, error } = useApiData(() => fetchEmploiTemps('1'), []);

  if (loading) return <div className="p-6 text-slate-400">Chargement de l'emploi du temps…</div>;
  if (error) return <div className="p-6 text-red-600">Erreur : {error}</div>;

  const monEmploiDuTemps = data ?? [];

  const getCoursForJour = (jour: string) => {
    return monEmploiDuTemps.filter(e => e.jour === jour);
  };

  const totalHeures = monEmploiDuTemps.reduce((acc, cours) => {
    const debut = parseInt(cours.heureDebut.split(':')[0]);
    const fin = parseInt(cours.heureFin.split(':')[0]);
    return acc + (fin - debut);
  }, 0);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Mon Emploi du Temps</h1>
          <p className="text-slate-500 mt-1">Semaine actuelle</p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="info" className="text-sm py-1.5 px-3 gap-1">
            <Clock size={14} />
            {totalHeures}h / 18h cette semaine
          </Badge>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card hover>
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                <Calendar size={20} className="text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Cours/semaine</p>
                <p className="text-xl font-bold text-slate-800">{monEmploiDuTemps.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card hover>
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center">
                <Clock size={20} className="text-emerald-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Heures</p>
                <p className="text-xl font-bold text-slate-800">{totalHeures}h</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card hover>
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
                <Users size={20} className="text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Classes</p>
                <p className="text-xl font-bold text-slate-800">{new Set(monEmploiDuTemps.map(c => c.classeId)).size}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card hover>
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
                <MapPin size={20} className="text-amber-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Salles</p>
                <p className="text-xl font-bold text-slate-800">{new Set(monEmploiDuTemps.map(c => c.salle)).size}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Weekly Schedule */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        {jours.map((jour) => {
          const cours = getCoursForJour(jour);
          return (
            <Card key={jour}>
              <CardHeader className="py-3 bg-slate-50">
                <CardTitle className="text-base text-center">{jour}</CardTitle>
              </CardHeader>
              <CardContent className="p-3 space-y-3">
                {cours.length > 0 ? (
                  cours.map((c) => (
                    <div
                      key={c.id}
                      className={cn(
                        'p-4 rounded-xl bg-gradient-to-br text-white',
                        matiereColors[c.matiere] || 'from-slate-500 to-slate-600'
                      )}
                    >
                      <div className="flex items-center gap-2 text-sm opacity-90">
                        <Clock size={14} />
                        <span>{c.heureDebut} - {c.heureFin}</span>
                      </div>
                      <p className="font-semibold mt-2">{c.matiere}</p>
                      <div className="mt-2 space-y-1 text-sm opacity-90">
                        <div className="flex items-center gap-2">
                          <Users size={14} />
                          <span>{c.classeNom}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin size={14} />
                          <span>{c.salle}</span>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="py-8 text-center text-slate-400 text-sm">
                    Pas de cours
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* List View */}
      <Card>
        <CardHeader>
          <CardTitle>Vue liste</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-slate-100">
            {monEmploiDuTemps.map((cours) => (
              <div key={cours.id} className="px-6 py-4 flex items-center gap-4 hover:bg-slate-50">
                <div className="w-20 text-center">
                  <p className="font-semibold text-slate-800">{cours.jour.substring(0, 3)}</p>
                  <p className="text-sm text-slate-500">{cours.heureDebut}</p>
                </div>
                <div className="w-1 h-12 rounded-full bg-gradient-to-b from-blue-500 to-indigo-500" />
                <div className="flex-1">
                  <p className="font-medium text-slate-800">{cours.matiere}</p>
                  <p className="text-sm text-slate-500">{cours.classeNom}</p>
                </div>
                <div className="text-right">
                  <Badge variant="info">{cours.salle}</Badge>
                  <p className="text-xs text-slate-400 mt-1">2h</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
