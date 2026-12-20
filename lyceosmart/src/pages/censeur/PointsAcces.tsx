import { useState } from 'react';
import { Shield, Lock, Unlock, Activity, AlertTriangle, RefreshCw, Settings } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { fetchPointsAcces } from '../../lib/data';
import { useApiData } from '../../lib/useApiData';
import { format } from 'date-fns';

const evenementsAcces = [
  { id: '1', point: 'Entrée Principale', type: 'ACCES_AUTORISE', utilisateur: 'ADJAKOU Koffi', heure: '07:25:12' },
  { id: '2', point: 'Laboratoire Sciences', type: 'TENTATIVE_REFUSEE', utilisateur: 'Inconnu', heure: '08:15:45' },
  { id: '3', point: 'Salle Informatique', type: 'ACCES_AUTORISE', utilisateur: 'KOUDJO Emmanuel', heure: '08:30:00' },
  { id: '4', point: 'Entrée Principale', type: 'ACCES_AUTORISE', utilisateur: 'GANGBE Solange', heure: '07:35:22' },
  { id: '5', point: 'Bibliothèque', type: 'PORTE_FORCEE', utilisateur: '-', heure: '09:12:33' },
  { id: '6', point: 'Atelier Technique', type: 'ACCES_AUTORISE', utilisateur: 'TOGBE Aristide', heure: '10:00:15' },
];

export default function PointsAcces() {
  const [selectedPoint, setSelectedPoint] = useState<string | null>(null);
  const { data, loading, error } = useApiData(fetchPointsAcces, []);
  const pointsAcces = data ?? [];

  if (loading) return <div className="p-6 text-slate-400">Chargement des points d'accès…</div>;
  if (error) return <div className="p-6 text-red-600">Erreur : {error}</div>;

  const stats = {
    ouverts: pointsAcces.filter(p => p.etat === 'OUVERT').length,
    fermes: pointsAcces.filter(p => p.etat === 'FERME').length,
    alertes: evenementsAcces.filter(e => e.type !== 'ACCES_AUTORISE').length,
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Contrôle d'Accès</h1>
          <p className="text-slate-500 mt-1">Gestion des points d'accès sécurisés</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="gap-2">
            <RefreshCw size={18} />
            Actualiser
          </Button>
          <Button variant="primary" className="gap-2">
            <Settings size={18} />
            Configuration
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-emerald-500 to-teal-600 text-white border-0">
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-emerald-100 text-sm">Points ouverts</p>
                <p className="text-3xl font-bold">{stats.ouverts}</p>
              </div>
              <Unlock size={32} className="text-emerald-200" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-slate-600 to-slate-700 text-white border-0">
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-300 text-sm">Points fermés</p>
                <p className="text-3xl font-bold">{stats.fermes}</p>
              </div>
              <Lock size={32} className="text-slate-400" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-red-500 to-rose-600 text-white border-0">
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-red-100 text-sm">Alertes</p>
                <p className="text-3xl font-bold">{stats.alertes}</p>
              </div>
              <AlertTriangle size={32} className="text-red-200" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-blue-500 to-indigo-600 text-white border-0">
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-100 text-sm">Total points</p>
                <p className="text-3xl font-bold">{pointsAcces.length}</p>
              </div>
              <Shield size={32} className="text-blue-200" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Points d'accès */}
        <div className="lg:col-span-1 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Points d'accès</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-slate-100">
                {pointsAcces.map((point) => (
                  <div
                    key={point.id}
                    onClick={() => setSelectedPoint(point.id)}
                    className={`px-6 py-4 cursor-pointer hover:bg-slate-50 transition-colors ${
                      selectedPoint === point.id ? 'bg-emerald-50 border-l-4 border-emerald-500' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                          point.etat === 'OUVERT'
                            ? 'bg-emerald-100 text-emerald-600'
                            : 'bg-slate-100 text-slate-500'
                        }`}>
                          {point.etat === 'OUVERT' ? <Unlock size={20} /> : <Lock size={20} />}
                        </div>
                        <div>
                          <p className="font-medium text-slate-800">{point.libelle}</p>
                          <p className="text-sm text-slate-500">
                            Dernier accès: {point.dernierEvenement
                              ? format(new Date(point.dernierEvenement), 'HH:mm')
                              : '-'}
                          </p>
                        </div>
                      </div>
                      <Badge variant={point.etat === 'OUVERT' ? 'success' : 'default'}>
                        {point.etat}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Détails et événements */}
        <div className="lg:col-span-2 space-y-6">
          {/* Point sélectionné */}
          {selectedPoint && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>
                    {pointsAcces.find(p => p.id === selectedPoint)?.libelle}
                  </CardTitle>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="gap-1">
                      <Lock size={16} />
                      Verrouiller
                    </Button>
                    <Button variant="primary" size="sm" className="gap-1">
                      <Unlock size={16} />
                      Déverrouiller
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="p-4 rounded-xl bg-slate-50">
                    <p className="text-sm text-slate-500">État actuel</p>
                    <p className="text-lg font-semibold text-slate-800 mt-1">
                      {pointsAcces.find(p => p.id === selectedPoint)?.etat}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50">
                    <p className="text-sm text-slate-500">Accès aujourd'hui</p>
                    <p className="text-lg font-semibold text-slate-800 mt-1">47</p>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50">
                    <p className="text-sm text-slate-500">Tentatives refusées</p>
                    <p className="text-lg font-semibold text-red-600 mt-1">2</p>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50">
                    <p className="text-sm text-slate-500">Dernier accès</p>
                    <p className="text-lg font-semibold text-slate-800 mt-1">08:45</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Journal des événements */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Activity size={20} className="text-blue-500" />
                  Journal des accès
                </CardTitle>
                <Badge variant="info">Temps réel</Badge>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-slate-100">
                {evenementsAcces.map((event) => (
                  <div key={event.id} className="px-6 py-3 flex items-center justify-between hover:bg-slate-50">
                    <div className="flex items-center gap-3">
                      <div className={`w-2 h-2 rounded-full ${
                        event.type === 'ACCES_AUTORISE' ? 'bg-emerald-500' :
                        event.type === 'TENTATIVE_REFUSEE' ? 'bg-amber-500' : 'bg-red-500'
                      }`} />
                      <div>
                        <p className="font-medium text-slate-800">{event.point}</p>
                        <p className="text-sm text-slate-500">{event.utilisateur}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <Badge variant={
                        event.type === 'ACCES_AUTORISE' ? 'success' :
                        event.type === 'TENTATIVE_REFUSEE' ? 'warning' : 'danger'
                      }>
                        {event.type === 'ACCES_AUTORISE' ? 'Autorisé' :
                         event.type === 'TENTATIVE_REFUSEE' ? 'Refusé' : 'Alerte'}
                      </Badge>
                      <p className="text-xs text-slate-400 mt-1">{event.heure}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Info card */}
      <Card>
        <CardContent className="py-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
              <Shield size={24} className="text-amber-600" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-800">Accès par badge RFID</h3>
              <p className="text-sm text-slate-500 mt-1">
                Les lecteurs RFID assurent le pointage des élèves dans les classes. La surveillance visuelle du portail est assurée séparément par la caméra TP-Link reliée à l’espace de surveillance.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
