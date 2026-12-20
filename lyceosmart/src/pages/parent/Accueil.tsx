import { useState, useEffect } from 'react';
import { UserCheck, Clock, XCircle, Calendar, Bell, CheckCircle } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { fetchEleves } from '../../lib/data';
import { useApiData } from '../../lib/useApiData';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isToday } from 'date-fns';
import { fr } from 'date-fns/locale';
import { cn } from '../../utils/cn';

// Generate mock presence calendar
const generateCalendarData = () => {
  const today = new Date();
  const start = startOfMonth(today);
  const end = endOfMonth(today);
  const days = eachDayOfInterval({ start, end });

  return days.map((day, idx) => ({
    date: day,
    status: day > today ? 'future' :
      idx % 7 === 0 ? 'weekend' :
      idx % 13 === 0 ? 'absent' :
      idx % 11 === 0 ? 'retard' : 'present',
  }));
};

export default function ParentAccueil() {
  const [currentTime, setCurrentTime] = useState(new Date());
  const calendarData = generateCalendarData();
  // Premier élève = enfant rattaché (démo). Récupéré depuis l'API.
  const { data: eleves, loading, error } = useApiData(() => fetchEleves(), []);

  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(interval);
  }, []);

  if (loading) return <div className="p-6 text-slate-400">Chargement…</div>;
  if (error) return <div className="p-6 text-red-600">Erreur : {error}</div>;
  const monEnfant = (eleves ?? [])[0];
  if (!monEnfant) return <div className="p-6 text-slate-500">Aucun élève rattaché.</div>;

  const stats = {
    absences: calendarData.filter(d => d.status === 'absent').length,
    retards: calendarData.filter(d => d.status === 'retard').length,
    presences: calendarData.filter(d => d.status === 'present').length,
  };

  const dernierPointage = '07:25';
  const statutJour = 'Présent';

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Bonjour, M. ADJAKOU 👋</h1>
          <p className="text-slate-500 mt-1">
            {format(currentTime, "EEEE d MMMM yyyy", { locale: fr })}
          </p>
        </div>
        <Badge variant="info" className="text-sm py-1.5 px-3">
          ID Parent: PAR-2024-001
        </Badge>
      </div>

      {/* Child Card */}
      <Card className="bg-gradient-to-r from-emerald-500 to-teal-600 text-white border-0">
        <CardContent className="py-6">
          <div className="flex flex-col md:flex-row md:items-center gap-6">
            <div className="w-20 h-20 rounded-2xl bg-white/20 flex items-center justify-center text-3xl font-bold">
              {monEnfant.prenom[0]}{monEnfant.nom[0]}
            </div>
            <div className="flex-1">
              <h2 className="text-2xl font-bold">{monEnfant.nom} {monEnfant.prenom}</h2>
              <p className="text-emerald-100 mt-1">
                Classe: {monEnfant.classe} • Matricule: {monEnfant.matricule}
              </p>
            </div>
            <div className="flex flex-col items-end gap-2">
              <Badge className="bg-white/20 text-white border-0 py-1.5 px-3">
                <CheckCircle size={14} className="mr-1" />
                {statutJour}
              </Badge>
              <p className="text-sm text-emerald-100">
                Dernier pointage: {dernierPointage}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card hover>
          <CardContent className="py-4 text-center">
            <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center mx-auto">
              <UserCheck size={24} className="text-emerald-600" />
            </div>
            <p className="text-3xl font-bold text-slate-800 mt-3">{stats.presences}</p>
            <p className="text-sm text-slate-500">Jours présent</p>
          </CardContent>
        </Card>
        <Card hover>
          <CardContent className="py-4 text-center">
            <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center mx-auto">
              <Clock size={24} className="text-amber-600" />
            </div>
            <p className="text-3xl font-bold text-slate-800 mt-3">{stats.retards}</p>
            <p className="text-sm text-slate-500">Retards</p>
          </CardContent>
        </Card>
        <Card hover>
          <CardContent className="py-4 text-center">
            <div className="w-12 h-12 rounded-xl bg-red-100 flex items-center justify-center mx-auto">
              <XCircle size={24} className="text-red-600" />
            </div>
            <p className="text-3xl font-bold text-slate-800 mt-3">{stats.absences}</p>
            <p className="text-sm text-slate-500">Absences</p>
          </CardContent>
        </Card>
      </div>

      {/* Calendar */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Calendar size={20} className="text-emerald-500" />
              Calendrier de présence - {format(currentTime, 'MMMM yyyy', { locale: fr })}
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          {/* Calendar grid */}
          <div className="grid grid-cols-7 gap-2">
            {['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map((day) => (
              <div key={day} className="text-center text-sm font-medium text-slate-500 py-2">
                {day}
              </div>
            ))}

            {/* Empty cells for days before month starts */}
            {Array.from({ length: (calendarData[0]?.date.getDay() || 0) - 1 }).map((_, i) => (
              <div key={`empty-${i}`} className="aspect-square" />
            ))}

            {calendarData.map((day, idx) => (
              <div
                key={idx}
                className={cn(
                  'aspect-square rounded-lg flex items-center justify-center text-sm font-medium transition-all',
                  day.status === 'present' && 'bg-emerald-100 text-emerald-700',
                  day.status === 'absent' && 'bg-red-100 text-red-700',
                  day.status === 'retard' && 'bg-amber-100 text-amber-700',
                  day.status === 'weekend' && 'bg-slate-50 text-slate-400',
                  day.status === 'future' && 'bg-slate-50 text-slate-300',
                  isToday(day.date) && 'ring-2 ring-emerald-500 ring-offset-2'
                )}
              >
                {format(day.date, 'd')}
              </div>
            ))}
          </div>

          {/* Legend */}
          <div className="flex justify-center gap-6 mt-6 pt-4 border-t border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-emerald-100" />
              <span className="text-sm text-slate-600">Présent</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-amber-100" />
              <span className="text-sm text-slate-600">Retard</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-red-100" />
              <span className="text-sm text-slate-600">Absent</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Recent Alerts */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell size={20} className="text-red-500" />
            Dernières notifications
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-slate-100">
            <div className="px-6 py-4 flex items-start gap-4 hover:bg-slate-50">
              <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center shrink-0">
                <CheckCircle size={20} className="text-emerald-600" />
              </div>
              <div className="flex-1">
                <p className="font-medium text-slate-800">Arrivée confirmée</p>
                <p className="text-sm text-slate-500">Votre enfant est arrivé au lycée à 07:25</p>
                <p className="text-xs text-slate-400 mt-1">Aujourd'hui, 07:25</p>
              </div>
            </div>
            <div className="px-6 py-4 flex items-start gap-4 hover:bg-slate-50">
              <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center shrink-0">
                <Clock size={20} className="text-amber-600" />
              </div>
              <div className="flex-1">
                <p className="font-medium text-slate-800">Retard signalé</p>
                <p className="text-sm text-slate-500">Retard de 10 minutes enregistré</p>
                <p className="text-xs text-slate-400 mt-1">Hier, 07:40</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Contact */}
      <Card>
        <CardContent className="py-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
              <Bell size={24} className="text-blue-600" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-slate-800">Notifications activées</h3>
              <p className="text-sm text-slate-500">
                Vous recevrez les alertes par SMS au {monEnfant.contactParent.telephone}
                et par email à {monEnfant.contactParent.email}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
