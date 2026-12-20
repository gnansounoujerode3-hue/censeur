// Espace technique — réservé à l'administrateur développeur.
import { Server, Database, Cpu, Clock, Users, AlertCircle } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { fetchSystemInfo } from '../../lib/data';
import { useApiData } from '../../lib/useApiData';
import { useAuth } from '../../auth/AuthContext';

function fmtUptime(s: number) {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${h}h ${m}m ${sec}s`;
}

export default function Systeme() {
  const { user } = useAuth();
  const { data, loading, error } = useApiData(fetchSystemInfo, []);

  // Garde-fou côté UI (la vraie sécurité est côté API).
  if (user?.role !== 'admin') {
    return (
      <div className="p-6">
        <div className="flex items-center gap-2 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800">
          <AlertCircle size={20} /> Accès réservé à l'administrateur.
        </div>
      </div>
    );
  }

  if (loading) return <div className="p-6 text-slate-400">Chargement des informations système…</div>;
  if (error) return <div className="p-6 text-red-600">Erreur : {error}</div>;
  if (!data) return null;

  const infos = [
    { icon: <Database size={22} />, label: 'Base de données', value: data.db, color: 'emerald' },
    { icon: <Cpu size={22} />, label: 'Node.js', value: data.node, color: 'blue' },
    { icon: <Clock size={22} />, label: 'Uptime', value: fmtUptime(data.uptimeSeconds), color: 'purple' },
    { icon: <Server size={22} />, label: 'Mémoire (RSS)', value: `${data.memoryMb} Mo`, color: 'amber' },
  ];
  const colorMap: Record<string, string> = {
    emerald: 'bg-emerald-100 text-emerald-600',
    blue: 'bg-blue-100 text-blue-600',
    purple: 'bg-purple-100 text-purple-600',
    amber: 'bg-amber-100 text-amber-600',
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <Server className="text-slate-700" /> Espace technique
        </h1>
        <p className="text-slate-500 mt-1">
          {data.platform} · {data.hostname} — réservé à l'administrateur développeur.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {infos.map((i) => (
          <Card key={i.label} hover>
            <CardContent className="py-4">
              <div className="flex items-center gap-3">
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${colorMap[i.color]}`}>
                  {i.icon}
                </div>
                <div>
                  <p className="text-sm text-slate-500">{i.label}</p>
                  <p className="text-lg font-bold text-slate-800 font-mono">{i.value}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>Volumétrie de la base</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2">
              {Object.entries(data.counts).map(([table, n]) => (
                <div key={table} className="flex items-center justify-between text-sm border-b border-slate-100 py-1.5">
                  <span className="font-mono text-slate-600">{table}</span>
                  <Badge variant="info">{n}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Users size={18} /> Comptes par rôle</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {Object.entries(data.roles).map(([role, n]) => (
                <div key={role} className="flex items-center justify-between text-sm border-b border-slate-100 py-1.5">
                  <span className="capitalize text-slate-600">{role}</span>
                  <Badge variant={role === 'admin' ? 'danger' : 'default'}>{n}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
