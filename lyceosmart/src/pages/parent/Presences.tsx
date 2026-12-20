import { useState } from 'react';
import { Calendar, Clock, CheckCircle, XCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../../components/ui/Table';
import { format, subMonths, addMonths, startOfMonth, endOfMonth, eachDayOfInterval } from 'date-fns';
import { fr } from 'date-fns/locale';

// Mock presence history
const generateHistory = (month: Date) => {
  const start = startOfMonth(month);
  const end = endOfMonth(month);
  const days = eachDayOfInterval({ start, end });

  return days
    .filter(d => d.getDay() !== 0 && d.getDay() !== 6) // Exclude weekends
    .filter(d => d <= new Date()) // Only past dates
    .map((day, idx) => ({
      id: `${idx}`,
      date: day,
      heureArrivee: idx % 13 === 0 ? null : `07:${15 + (idx * 3) % 30}`,
      heureDepart: idx % 13 === 0 ? null : `17:${20 + (idx * 2) % 20}`,
      statut: idx % 13 === 0 ? 'ABSENT' : idx % 7 === 0 ? 'RETARD' : 'PRESENT',
    }));
};

export default function ParentPresences() {
  const [selectedMonth, setSelectedMonth] = useState(new Date());
  const presenceHistory = generateHistory(selectedMonth);

  const stats = {
    presents: presenceHistory.filter(p => p.statut === 'PRESENT').length,
    retards: presenceHistory.filter(p => p.statut === 'RETARD').length,
    absents: presenceHistory.filter(p => p.statut === 'ABSENT').length,
  };

  const tauxPresence = Math.round((stats.presents / presenceHistory.length) * 100);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Historique des Présences</h1>
          <p className="text-slate-500 mt-1">ADJAKOU Koffi - 2nde A</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={() => setSelectedMonth(subMonths(selectedMonth, 1))}>
            <ChevronLeft size={18} />
          </Button>
          <span className="px-4 py-2 bg-slate-100 rounded-xl font-medium">
            {format(selectedMonth, 'MMMM yyyy', { locale: fr })}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSelectedMonth(addMonths(selectedMonth, 1))}
            disabled={selectedMonth >= new Date()}
          >
            <ChevronRight size={18} />
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-emerald-500 to-teal-600 text-white border-0">
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <CheckCircle size={32} className="text-emerald-200" />
              <div>
                <p className="text-emerald-100 text-sm">Présences</p>
                <p className="text-2xl font-bold">{stats.presents}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-amber-500 to-orange-600 text-white border-0">
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <Clock size={32} className="text-amber-200" />
              <div>
                <p className="text-amber-100 text-sm">Retards</p>
                <p className="text-2xl font-bold">{stats.retards}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-red-500 to-rose-600 text-white border-0">
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <XCircle size={32} className="text-red-200" />
              <div>
                <p className="text-red-100 text-sm">Absences</p>
                <p className="text-2xl font-bold">{stats.absents}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-blue-500 to-indigo-600 text-white border-0">
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <Calendar size={32} className="text-blue-200" />
              <div>
                <p className="text-blue-100 text-sm">Taux présence</p>
                <p className="text-2xl font-bold">{tauxPresence}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Progress Bar */}
      <Card>
        <CardContent className="py-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-700">Taux de présence du mois</span>
            <span className="text-sm font-bold text-emerald-600">{tauxPresence}%</span>
          </div>
          <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all"
              style={{ width: `${tauxPresence}%` }}
            />
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardHeader>
          <CardTitle>Détail des présences</CardTitle>
        </CardHeader>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Jour</TableHead>
              <TableHead>Heure d'arrivée</TableHead>
              <TableHead>Heure de départ</TableHead>
              <TableHead>Statut</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {presenceHistory.map((presence) => (
              <TableRow key={presence.id}>
                <TableCell className="font-medium">
                  {format(presence.date, 'dd/MM/yyyy')}
                </TableCell>
                <TableCell>
                  {format(presence.date, 'EEEE', { locale: fr })}
                </TableCell>
                <TableCell>
                  {presence.heureArrivee ? (
                    <span className="font-mono">{presence.heureArrivee}</span>
                  ) : (
                    <span className="text-slate-400">--:--</span>
                  )}
                </TableCell>
                <TableCell>
                  {presence.heureDepart ? (
                    <span className="font-mono">{presence.heureDepart}</span>
                  ) : (
                    <span className="text-slate-400">--:--</span>
                  )}
                </TableCell>
                <TableCell>
                  <Badge variant={
                    presence.statut === 'PRESENT' ? 'success' :
                    presence.statut === 'RETARD' ? 'warning' : 'danger'
                  }>
                    {presence.statut === 'PRESENT' ? 'Présent' :
                     presence.statut === 'RETARD' ? 'Retard' : 'Absent'}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
