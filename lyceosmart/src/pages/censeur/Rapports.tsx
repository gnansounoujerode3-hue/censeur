import { useState } from 'react';
import { FileText, Download, Calendar, Clock, BarChart3, Users, PieChart, Printer } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { fetchClasses, downloadReport } from '../../lib/data';
import type { ReportType } from '../../lib/data';
import { useApiData } from '../../lib/useApiData';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

const rapportTypes = [
  {
    id: 'presence-mensuelle',
    title: 'Rapport mensuel de présence',
    description: 'Présences, absences et retards par classe',
    icon: <Users size={24} />,
    color: 'from-emerald-500 to-teal-600',
  },
  {
    id: 'ponctualite-personnel',
    title: 'Relevé de ponctualité',
    description: 'Personnel enseignant et administratif',
    icon: <Clock size={24} />,
    color: 'from-blue-500 to-indigo-600',
  },
  {
    id: 'statistiques-acces',
    title: 'Statistiques d\'accès',
    description: 'Utilisation des locaux et anomalies',
    icon: <BarChart3 size={24} />,
    color: 'from-purple-500 to-violet-600',
  },
  {
    id: 'synthese',
    title: 'Tableau de bord synthétique',
    description: 'Indicateurs clés consolidés',
    icon: <PieChart size={24} />,
    color: 'from-amber-500 to-orange-600',
  },
];

const recentRapports: { id: string; reportType: ReportType; type: string; classe: string; date: string; format: 'PDF' | 'Excel' }[] = [
  { id: '1', reportType: 'presence-mensuelle', type: 'Présence mensuelle', classe: '2nde A', date: '2024-11-30', format: 'PDF' },
  { id: '2', reportType: 'ponctualite-personnel', type: 'Ponctualité personnel', classe: '-', date: '2024-11-29', format: 'Excel' },
  { id: '3', reportType: 'statistiques-acces', type: 'Statistiques accès', classe: '-', date: '2024-11-28', format: 'PDF' },
  { id: '4', reportType: 'synthese', type: 'Tableau de bord synthétique', classe: '-', date: '2024-11-27', format: 'Excel' },
];

export default function Rapports() {
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [selectedClasse, setSelectedClasse] = useState<string>('all');
  const [dateDebut, setDateDebut] = useState(format(new Date(new Date().setMonth(new Date().getMonth() - 1)), 'yyyy-MM-dd'));
  const [dateFin, setDateFin] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [exportFormat, setExportFormat] = useState<'pdf' | 'excel'>('pdf');
  const [isGenerating, setIsGenerating] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const { data: classesData } = useApiData(fetchClasses, []);
  const classes = classesData ?? [];

  // Génère et télécharge un vrai fichier PDF / Excel depuis l'API.
  const handleGenerate = async (forceFormat?: 'pdf' | 'excel') => {
    if (!selectedType) return;
    const fmt = forceFormat ?? exportFormat;
    setIsGenerating(true);
    setNotice(null);
    try {
      await downloadReport(selectedType as ReportType, {
        format: fmt,
        classe: selectedClasse,
        dateDebut,
        dateFin,
      });
      setNotice({ type: 'ok', text: `Rapport ${fmt.toUpperCase()} généré et téléchargé.` });
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Échec de la génération.' });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Génération de Rapports</h1>
          <p className="text-slate-500 mt-1">Exportez vos données en PDF ou Excel</p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="info" className="text-sm py-1.5 px-3">
            <Calendar size={14} className="mr-1" />
            {format(new Date(), "MMMM yyyy", { locale: fr })}
          </Badge>
        </div>
      </div>

      {/* Report Types */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {rapportTypes.map((type) => (
          <Card
            key={type.id}
            hover
            className={`cursor-pointer transition-all ${
              selectedType === type.id ? 'ring-2 ring-emerald-500 border-emerald-500' : ''
            }`}
            onClick={() => setSelectedType(type.id)}
          >
            <CardContent className="py-6">
              <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${type.color} flex items-center justify-center text-white mb-4`}>
                {type.icon}
              </div>
              <h3 className="font-semibold text-slate-800">{type.title}</h3>
              <p className="text-sm text-slate-500 mt-1">{type.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Configuration */}
      {selectedType && (
        <Card>
          <CardHeader>
            <CardTitle>Configuration du rapport</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {(selectedType === 'presence-mensuelle') && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Classe</label>
                  <select
                    value={selectedClasse}
                    onChange={(e) => setSelectedClasse(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-500 outline-none bg-white"
                  >
                    <option value="all">Toutes les classes</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>{c.nom}</option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Date début</label>
                <input
                  type="date"
                  value={dateDebut}
                  onChange={(e) => setDateDebut(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-500 outline-none bg-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Date fin</label>
                <input
                  type="date"
                  value={dateFin}
                  onChange={(e) => setDateFin(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-500 outline-none bg-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Format</label>
                <div className="flex rounded-xl bg-slate-100 p-1">
                  <button
                    onClick={() => setExportFormat('pdf')}
                    className={`flex-1 px-4 py-2 rounded-lg font-medium transition-all ${
                      exportFormat === 'pdf' ? 'bg-white shadow text-emerald-600' : 'text-slate-600'
                    }`}
                  >
                    PDF
                  </button>
                  <button
                    onClick={() => setExportFormat('excel')}
                    className={`flex-1 px-4 py-2 rounded-lg font-medium transition-all ${
                      exportFormat === 'excel' ? 'bg-white shadow text-emerald-600' : 'text-slate-600'
                    }`}
                  >
                    Excel
                  </button>
                </div>
              </div>
            </div>
            {notice && (
              <div className={`mt-4 flex items-start gap-2 p-3 rounded-xl text-sm border ${
                notice.type === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-red-50 border-red-200 text-red-700'}`}>
                <FileText size={18} className="mt-0.5 shrink-0" />
                <span>{notice.text}</span>
              </div>
            )}
            <div className="flex justify-end gap-3 mt-6 pt-6 border-t border-slate-100">
              <Button variant="outline" className="gap-2" onClick={() => handleGenerate('pdf')} disabled={isGenerating}>
                <Printer size={18} />
                Aperçu PDF
              </Button>
              <Button
                variant="primary"
                className="gap-2"
                onClick={() => handleGenerate()}
                disabled={isGenerating}
              >
                {isGenerating ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Génération...
                  </>
                ) : (
                  <>
                    <Download size={18} />
                    Générer le rapport
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Reports */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Rapports récents</CardTitle>
            <Button variant="ghost" size="sm">Voir tout</Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-slate-100">
            {recentRapports.map((rapport) => (
              <div key={rapport.id} className="px-6 py-4 flex items-center justify-between hover:bg-slate-50">
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                    rapport.format === 'PDF' ? 'bg-red-100 text-red-600' : 'bg-emerald-100 text-emerald-600'
                  }`}>
                    <FileText size={20} />
                  </div>
                  <div>
                    <p className="font-medium text-slate-800">{rapport.type}</p>
                    <p className="text-sm text-slate-500">
                      {rapport.classe !== '-' && `${rapport.classe} • `}
                      {format(new Date(rapport.date), "dd MMMM yyyy", { locale: fr })}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant={rapport.format === 'PDF' ? 'danger' : 'success'}>
                    {rapport.format}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="gap-1"
                    onClick={() => downloadReport(rapport.reportType, {
                      format: rapport.format === 'PDF' ? 'pdf' : 'excel',
                      classe: rapport.classe !== '-' ? rapport.classe : undefined,
                    }).catch((e) => setNotice({ type: 'err', text: e instanceof Error ? e.message : 'Échec.' }))}
                  >
                    <Download size={16} />
                    Télécharger
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Help Section */}
      <Card>
        <CardContent className="py-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center shrink-0">
              <FileText size={24} className="text-blue-600" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-800">À propos des rapports</h3>
              <p className="text-sm text-slate-500 mt-1">
                Les rapports sont générés à partir des données en temps réel du système.
                Les fichiers PDF sont optimisés pour l'impression tandis que les fichiers Excel
                permettent des analyses complémentaires. Les rapports peuvent être programmés
                pour une génération automatique hebdomadaire ou mensuelle.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
