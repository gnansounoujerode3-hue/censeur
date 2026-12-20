import { useState, useEffect } from 'react';
import {
  Users, UserCheck, Clock, AlertTriangle, TrendingUp,
  Activity, Bell, ChevronRight, Wifi
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { StatCard } from '../../components/ui/StatCard';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { fetchStatsJour, fetchPresences, fetchAlertes, fetchPointsAcces } from '../../lib/data';
import { useApiData } from '../../lib/useApiData';
import { useRealtime } from '../../lib/useRealtime';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

const COLORS = ['#10b981', '#f59e0b', '#ef4444'];

// Séries de tendance (présentation) — gardées en statique côté front.
const statistiquesHebdo = [
  { jour: 'Lun', presences: 305, absences: 7, retards: 12 },
  { jour: 'Mar', presences: 298, absences: 14, retards: 8 },
  { jour: 'Mer', presences: 301, absences: 11, retards: 15 },
  { jour: 'Jeu', presences: 295, absences: 17, retards: 10 },
  { jour: 'Ven', presences: 287, absences: 25, retards: 18 },
];
const statistiquesMensuelles = [
  { semaine: 'S1', tauxPresence: 94, tauxPonctualite: 89 },
  { semaine: 'S2', tauxPresence: 92, tauxPonctualite: 91 },
  { semaine: 'S3', tauxPresence: 95, tauxPonctualite: 88 },
  { semaine: 'S4', tauxPresence: 91, tauxPonctualite: 85 },
];

export default function CenseurDashboard() {
  const [currentTime, setCurrentTime] = useState(new Date());
  const { data: statistiquesJour, loading, error } = useApiData(fetchStatsJour, []);
  const { data: presencesData } = useApiData(() => fetchPresences(), []);
  const { data: alertesData } = useApiData(fetchAlertes, []);
  const { data: pointsData } = useApiData(fetchPointsAcces, []);
  // Flux temps réel des pointages (WebSocket).
  const { connected, events: liveEvents } = useRealtime();

  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  if (loading || !statistiquesJour) return <div className="p-6 text-slate-400">Chargement du tableau de bord…</div>;
  if (error) return <div className="p-6 text-red-600">Erreur : {error}</div>;

  const alertes = alertesData ?? [];
  const pointsAcces = pointsData ?? [];

  // Fusionne les pointages reçus en direct (WebSocket) avec ceux de la base.
  const livePointages = liveEvents
    .filter((e) => e.type === 'pointage' && e.presence)
    .map((e) => ({ ...e.presence!, _live: true }));
  const presencesRecentes = [
    ...livePointages,
    ...((presencesData ?? []).map((p) => ({ ...p, _live: false }))),
  ];

  const pieData = [
    { name: 'Présents', value: statistiquesJour.presentsEleves },
    { name: 'Retards', value: statistiquesJour.retardsEleves },
    { name: 'Absents', value: statistiquesJour.absentsEleves },
  ];

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Tableau de Bord</h1>
          <p className="text-slate-500 mt-1">
            {format(currentTime, "EEEE d MMMM yyyy", { locale: fr })} • {format(currentTime, "HH:mm:ss")}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className={`flex items-center gap-2 px-4 py-2 rounded-xl border ${
            connected ? 'bg-emerald-50 border-emerald-200' : 'bg-slate-50 border-slate-200'}`}>
            <Wifi size={18} className={connected ? 'text-emerald-600' : 'text-slate-400'} />
            <span className={`text-sm font-medium ${connected ? 'text-emerald-700' : 'text-slate-500'}`}>
              {connected ? 'Temps réel connecté' : 'Temps réel hors ligne'}
            </span>
            {connected && <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />}
          </div>
          <Button variant="primary" className="gap-2">
            <Activity size={18} />
            Actualiser
          </Button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        <StatCard
          title="Élèves présents"
          value={`${statistiquesJour.presentsEleves}/${statistiquesJour.totalEleves}`}
          subtitle={`${statistiquesJour.tauxPresenceEleves}% de présence`}
          icon={<Users size={24} />}
          trend={{ value: 2.5, isPositive: true }}
          color="emerald"
        />
        <StatCard
          title="Personnel présent"
          value={`${statistiquesJour.presentsPersonnel}/${statistiquesJour.totalPersonnel}`}
          subtitle={`${statistiquesJour.tauxPonctualitePersonnel}% ponctualité`}
          icon={<UserCheck size={24} />}
          trend={{ value: 1.2, isPositive: true }}
          color="blue"
        />
        <StatCard
          title="Retards du jour"
          value={statistiquesJour.retardsEleves + statistiquesJour.retardsPersonnel}
          subtitle="Élèves et personnel"
          icon={<Clock size={24} />}
          trend={{ value: 3, isPositive: false }}
          color="amber"
        />
        <StatCard
          title="Alertes envoyées"
          value={statistiquesJour.alertesEnvoyees}
          subtitle="SMS et emails"
          icon={<AlertTriangle size={24} />}
          color="red"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly Bar Chart */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Présences de la semaine</CardTitle>
              <Badge variant="info">Cette semaine</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statistiquesHebdo}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="jour" stroke="#64748b" />
                  <YAxis stroke="#64748b" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'white',
                      border: '1px solid #e2e8f0',
                      borderRadius: '12px',
                      boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                    }}
                  />
                  <Bar dataKey="presences" fill="#10b981" name="Présents" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="retards" fill="#f59e0b" name="Retards" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="absences" fill="#ef4444" name="Absents" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Pie Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Répartition du jour</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {pieData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-center gap-6 mt-4">
              {pieData.map((item, index) => (
                <div key={item.name} className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index] }} />
                  <span className="text-sm text-slate-600">{item.name}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Monthly Trend and Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Trend */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Tendance mensuelle</CardTitle>
              <TrendingUp size={20} className="text-emerald-500" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={statistiquesMensuelles}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="semaine" stroke="#64748b" />
                  <YAxis stroke="#64748b" domain={[80, 100]} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'white',
                      border: '1px solid #e2e8f0',
                      borderRadius: '12px'
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="tauxPresence"
                    stroke="#10b981"
                    strokeWidth={2}
                    dot={{ fill: '#10b981' }}
                    name="Taux de présence (%)"
                  />
                  <Line
                    type="monotone"
                    dataKey="tauxPonctualite"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    dot={{ fill: '#3b82f6' }}
                    name="Ponctualité (%)"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Activité récente</CardTitle>
              <Button variant="ghost" size="sm" className="gap-1 text-emerald-600">
                Voir tout <ChevronRight size={16} />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-slate-100">
              {presencesRecentes.slice(0, 6).map((presence, i) => (
                <div key={`${presence._live ? 'live' : 'db'}-${presence.id}-${i}`} className={`px-6 py-3 flex items-center justify-between hover:bg-slate-50 ${presence._live ? 'bg-emerald-50/40' : ''}`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${
                      presence.statut === 'PRESENT' ? 'bg-emerald-500' :
                      presence.statut === 'RETARD' ? 'bg-amber-500' : 'bg-red-500'
                    }`} />
                    <div>
                      <p className="font-medium text-slate-800 flex items-center gap-2">
                        {presence.utilisateurNom}
                        {presence._live && <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-100 px-1.5 py-0.5 rounded">LIVE</span>}
                      </p>
                      <p className="text-sm text-slate-500">{presence.pointAccesNom}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge variant={
                      presence.statut === 'PRESENT' ? 'success' :
                      presence.statut === 'RETARD' ? 'warning' : 'danger'
                    }>
                      {presence.type === 'ARRIVEE' ? 'Arrivée' : 'Départ'}
                    </Badge>
                    <p className="text-xs text-slate-400 mt-1">
                      {format(new Date(presence.dateHeure), 'HH:mm')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Alerts and Access Points */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Alerts */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Bell size={20} className="text-red-500" />
                Alertes récentes
              </CardTitle>
              <Badge variant="danger">{alertes.length} nouvelles</Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-slate-100">
              {alertes.map((alerte) => (
                <div key={alerte.id} className="px-6 py-4 hover:bg-slate-50">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-slate-800">{alerte.eleveNom}</p>
                        <Badge variant="info">{alerte.classe}</Badge>
                      </div>
                      <p className="text-sm text-slate-500 mt-1">{alerte.message}</p>
                    </div>
                    <div className="text-right">
                      {alerte.accuseReception ? (
                        <Badge variant="success">Confirmé</Badge>
                      ) : (
                        <Badge variant="warning">En attente</Badge>
                      )}
                      <p className="text-xs text-slate-400 mt-1">
                        {format(new Date(alerte.dateEnvoi), 'dd/MM HH:mm')}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Access Points Status */}
        <Card>
          <CardHeader>
            <CardTitle>État des points d'accès</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {pointsAcces.map((point) => (
                <div
                  key={point.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-3 h-3 rounded-full ${
                      point.etat === 'OUVERT' ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                    }`} />
                    <span className="font-medium text-slate-800">{point.libelle}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={point.etat === 'OUVERT' ? 'success' : 'default'}>
                      {point.etat}
                    </Badge>
                    {point.dernierEvenement && (
                      <span className="text-xs text-slate-400">
                        {format(new Date(point.dernierEvenement), 'HH:mm')}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* System Status */}
      <Card>
        <CardContent className="py-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-sm text-slate-600">Serveur central</span>
              </div>
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${connected ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`} />
                <span className="text-sm text-slate-600">Flux temps réel {connected ? '(actif)' : '(inactif)'}</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-sm text-slate-600">Base de données</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-amber-500" />
                <span className="text-sm text-slate-600">5 modules en synchro</span>
              </div>
            </div>
            <div className="text-sm text-slate-500">
              Dernière synchronisation : {format(new Date(), 'HH:mm:ss')}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
