import { useState, useEffect } from 'react';
import { Calendar, Clock, Users, BookOpen, AlertCircle, CheckCircle, ChevronRight } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { fetchEmploiTemps, fetchCahiersTexte } from '../../lib/data';
import { useApiData } from '../../lib/useApiData';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

export default function EnseignantAccueil() {
  const [currentTime, setCurrentTime] = useState(new Date());
  const { data: edtData } = useApiData(() => fetchEmploiTemps('1'), []);
  const { data: cahiersData } = useApiData(() => fetchCahiersTexte('1'), []);
  const emploiDuTemps = edtData ?? [];
  const cahiersTexte = cahiersData ?? [];

  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  // Cours du jour pour l'enseignant courant (id 1 pour la démo).
  const mesCoursAujourdhui = emploiDuTemps.filter(e => e.enseignantId === '1');
  const jourActuel = format(currentTime, 'EEEE', { locale: fr });
  const coursAujourdhui = mesCoursAujourdhui.filter(c =>
    c.jour.toLowerCase() === jourActuel.toLowerCase()
  );

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Bonjour, M. AHOUANDJINOU 👋</h1>
          <p className="text-slate-500 mt-1">
            {format(currentTime, "EEEE d MMMM yyyy", { locale: fr })} • {format(currentTime, "HH:mm")}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="success" className="text-sm py-1.5 px-3 gap-1">
            <CheckCircle size={14} />
            Pointage enregistré à 07:20
          </Badge>
        </div>
      </div>

      {/* Alert if no attendance */}
      <Card className="bg-gradient-to-r from-amber-50 to-orange-50 border-amber-200">
        <CardContent className="py-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center">
              <AlertCircle size={24} className="text-amber-600" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-amber-800">Rappel de cours</h3>
              <p className="text-sm text-amber-700">
                Vous avez un cours de Mathématiques avec la 2nde A dans 15 minutes (Salle 101)
              </p>
            </div>
            <Button variant="outline" size="sm">
              Voir détails
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card hover>
          <CardContent className="py-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center">
                <Calendar size={24} className="text-emerald-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Cours aujourd'hui</p>
                <p className="text-2xl font-bold text-slate-800">{coursAujourdhui.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card hover>
          <CardContent className="py-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
                <Clock size={24} className="text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Heures/semaine</p>
                <p className="text-2xl font-bold text-slate-800">16/18h</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card hover>
          <CardContent className="py-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center">
                <Users size={24} className="text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Mes classes</p>
                <p className="text-2xl font-bold text-slate-800">3</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card hover>
          <CardContent className="py-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center">
                <BookOpen size={24} className="text-amber-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Progression moy.</p>
                <p className="text-2xl font-bold text-slate-800">42%</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Today's Schedule */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Emploi du temps du jour</CardTitle>
              <Button variant="ghost" size="sm" className="gap-1 text-emerald-600">
                Voir tout <ChevronRight size={16} />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {coursAujourdhui.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {mesCoursAujourdhui.slice(0, 4).map((cours, idx) => (
                  <div key={cours.id} className="px-6 py-4 flex items-center gap-4 hover:bg-slate-50">
                    <div className="text-center">
                      <p className="text-lg font-bold text-slate-800">{cours.heureDebut}</p>
                      <p className="text-sm text-slate-400">{cours.heureFin}</p>
                    </div>
                    <div className="w-1 h-12 rounded-full bg-gradient-to-b from-emerald-500 to-teal-500" />
                    <div className="flex-1">
                      <p className="font-medium text-slate-800">{cours.matiere}</p>
                      <p className="text-sm text-slate-500">{cours.classeNom} • {cours.salle}</p>
                    </div>
                    <Badge variant={idx === 0 ? 'success' : 'default'}>
                      {cours.jour}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="px-6 py-8 text-center">
                <p className="text-slate-500">Aucun cours prévu aujourd'hui</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Cahier de Texte */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Cahier de texte récent</CardTitle>
              <Button variant="ghost" size="sm" className="gap-1 text-emerald-600">
                Nouveau <ChevronRight size={16} />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-slate-100">
              {cahiersTexte.filter(c => c.enseignantId === '1').map((cahier) => (
                <div key={cahier.id} className="px-6 py-4 hover:bg-slate-50">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium text-slate-800">{cahier.matiere}</p>
                      <p className="text-sm text-slate-500 mt-1 line-clamp-2">{cahier.contenu}</p>
                    </div>
                    <div className="text-right shrink-0 ml-4">
                      <Badge variant="info">{cahier.pourcentageAvancement}%</Badge>
                      <p className="text-xs text-slate-400 mt-1">
                        {format(new Date(cahier.date), 'dd/MM')}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardContent className="py-4">
          <h3 className="font-semibold text-slate-800 mb-4">Actions rapides</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Button variant="outline" className="h-auto py-4 flex-col gap-2">
              <Users size={24} className="text-emerald-600" />
              <span>Appel de classe</span>
            </Button>
            <Button variant="outline" className="h-auto py-4 flex-col gap-2">
              <BookOpen size={24} className="text-blue-600" />
              <span>Cahier de texte</span>
            </Button>
            <Button variant="outline" className="h-auto py-4 flex-col gap-2">
              <Calendar size={24} className="text-purple-600" />
              <span>Planifier DS</span>
            </Button>
            <Button variant="outline" className="h-auto py-4 flex-col gap-2">
              <Clock size={24} className="text-amber-600" />
              <span>Mon emploi du temps</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
