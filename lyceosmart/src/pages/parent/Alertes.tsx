import { useState } from 'react';
import { Bell, CheckCircle, Clock, AlertTriangle, Mail, Phone, Check } from 'lucide-react';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

const alertesParent = [
  {
    id: '1',
    type: 'absence',
    titre: 'Absence signalée',
    message: 'Votre enfant ADJAKOU Koffi n\'a pas pointé ce matin. Merci de nous contacter si cette absence est justifiée.',
    date: new Date(),
    canal: ['SMS', 'EMAIL'],
    accuseReception: false,
  },
  {
    id: '2',
    type: 'retard',
    titre: 'Retard enregistré',
    message: 'Votre enfant est arrivé avec 15 minutes de retard ce matin (08:15 au lieu de 08:00).',
    date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
    canal: ['EMAIL'],
    accuseReception: true,
  },
  {
    id: '3',
    type: 'absence',
    titre: 'Alerte absence',
    message: '3 absences consécutives non justifiées ont été enregistrées. Veuillez prendre contact avec le censorat.',
    date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
    canal: ['SMS', 'EMAIL'],
    accuseReception: true,
  },
  {
    id: '4',
    type: 'info',
    titre: 'Présence confirmée',
    message: 'Votre enfant a bien été présent toute la journée du lundi 25 novembre.',
    date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
    canal: ['EMAIL'],
    accuseReception: true,
  },
];

export default function ParentAlertes() {
  const [alertes, setAlertes] = useState(alertesParent);

  const handleConfirm = (id: string) => {
    setAlertes(alertes.map(a =>
      a.id === id ? { ...a, accuseReception: true } : a
    ));
  };

  const pendingCount = alertes.filter(a => !a.accuseReception).length;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Mes Alertes</h1>
          <p className="text-slate-500 mt-1">Notifications reçues pour ADJAKOU Koffi</p>
        </div>
        {pendingCount > 0 && (
          <Badge variant="warning" className="text-sm py-1.5 px-3 gap-1">
            <Bell size={14} />
            {pendingCount} alerte(s) en attente de confirmation
          </Badge>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card hover>
          <CardContent className="py-4 text-center">
            <p className="text-3xl font-bold text-slate-800">{alertes.length}</p>
            <p className="text-sm text-slate-500">Total alertes</p>
          </CardContent>
        </Card>
        <Card hover>
          <CardContent className="py-4 text-center">
            <p className="text-3xl font-bold text-amber-600">{pendingCount}</p>
            <p className="text-sm text-slate-500">En attente</p>
          </CardContent>
        </Card>
        <Card hover>
          <CardContent className="py-4 text-center">
            <p className="text-3xl font-bold text-emerald-600">
              {alertes.filter(a => a.accuseReception).length}
            </p>
            <p className="text-sm text-slate-500">Confirmées</p>
          </CardContent>
        </Card>
      </div>

      {/* Alerts List */}
      <div className="space-y-4">
        {alertes.map((alerte) => (
          <Card key={alerte.id} hover>
            <CardContent className="py-5">
              <div className="flex items-start gap-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                  alerte.type === 'absence' ? 'bg-red-100' :
                  alerte.type === 'retard' ? 'bg-amber-100' : 'bg-blue-100'
                }`}>
                  {alerte.type === 'absence' ? (
                    <AlertTriangle size={24} className="text-red-600" />
                  ) : alerte.type === 'retard' ? (
                    <Clock size={24} className="text-amber-600" />
                  ) : (
                    <CheckCircle size={24} className="text-blue-600" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold text-slate-800">{alerte.titre}</h3>
                      <p className="text-sm text-slate-500 mt-1">
                        {format(alerte.date, "EEEE d MMMM yyyy 'à' HH:mm", { locale: fr })}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {alerte.canal.includes('SMS') && (
                        <span className="inline-flex items-center gap-1 text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
                          <Phone size={10} />
                        </span>
                      )}
                      {alerte.canal.includes('EMAIL') && (
                        <span className="inline-flex items-center gap-1 text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded-full">
                          <Mail size={10} />
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="text-slate-600 mt-3">{alerte.message}</p>
                  <div className="flex items-center justify-between mt-4">
                    {alerte.accuseReception ? (
                      <Badge variant="success" className="gap-1">
                        <Check size={12} />
                        Accusé de réception envoyé
                      </Badge>
                    ) : (
                      <Button
                        variant="primary"
                        size="sm"
                        className="gap-1"
                        onClick={() => handleConfirm(alerte.id)}
                      >
                        <Check size={16} />
                        Confirmer la réception
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Info */}
      <Card>
        <CardContent className="py-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center shrink-0">
              <Bell size={24} className="text-emerald-600" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-800">Accusé de réception</h3>
              <p className="text-sm text-slate-500 mt-1">
                En confirmant la réception d'une alerte, vous indiquez au lycée que vous avez bien pris connaissance
                de l'information. Cela permet un meilleur suivi de la communication entre l'établissement et les familles.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
