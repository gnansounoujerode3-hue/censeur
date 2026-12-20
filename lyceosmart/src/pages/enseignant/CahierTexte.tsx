import { useState } from 'react';
import { Plus, Edit2, TrendingUp, CheckCircle } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { cn } from '../../utils/cn';

const mesClasses = ['2nde A', '1ère D', 'Tle D'];

export default function CahierTexte() {
  const [selectedClasse, setSelectedClasse] = useState<string>(mesClasses[0]);
  const [showNewEntry, setShowNewEntry] = useState(false);
  const [newEntry, setNewEntry] = useState({
    contenu: '',
    referenceProgram: '',
    pourcentage: 0,
  });

  // Mock entries for demonstration
  const entries = [
    {
      id: '1',
      date: new Date(),
      classe: '2nde A',
      matiere: 'Mathématiques',
      contenu: 'Introduction aux équations du second degré. Définition et forme canonique. Exercices d\'application.',
      referenceProgram: 'Chapitre 4 - Algèbre',
      pourcentageAvancement: 35,
    },
    {
      id: '2',
      date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      classe: '2nde A',
      matiere: 'Mathématiques',
      contenu: 'Résolution graphique des équations. Interprétation des solutions.',
      referenceProgram: 'Chapitre 4 - Algèbre',
      pourcentageAvancement: 30,
    },
    {
      id: '3',
      date: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
      classe: '2nde A',
      matiere: 'Mathématiques',
      contenu: 'Révision des identités remarquables. Préparation au chapitre suivant.',
      referenceProgram: 'Chapitre 3 - Calcul algébrique',
      pourcentageAvancement: 25,
    },
  ];

  const filteredEntries = entries.filter(e => e.classe === selectedClasse);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Cahier de Texte Numérique</h1>
          <p className="text-slate-500 mt-1">Suivi de la progression pédagogique</p>
        </div>
        <Button variant="primary" className="gap-2" onClick={() => setShowNewEntry(true)}>
          <Plus size={18} />
          Nouvelle entrée
        </Button>
      </div>

      {/* Class Selector */}
      <div className="flex flex-wrap gap-3">
        {mesClasses.map((classe) => (
          <button
            key={classe}
            onClick={() => setSelectedClasse(classe)}
            className={cn(
              'px-6 py-3 rounded-xl font-medium transition-all',
              selectedClasse === classe
                ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-lg'
                : 'bg-white border border-slate-200 text-slate-700 hover:border-emerald-500'
            )}
          >
            {classe}
          </button>
        ))}
      </div>

      {/* Progress Overview */}
      <Card>
        <CardHeader>
          <CardTitle>Progression du programme - {selectedClasse}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-slate-700">Avancement global</span>
                <span className="text-sm font-bold text-emerald-600">35%</span>
              </div>
              <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all"
                  style={{ width: '35%' }}
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4 pt-4">
              <div className="text-center p-4 rounded-xl bg-emerald-50">
                <p className="text-2xl font-bold text-emerald-600">12</p>
                <p className="text-sm text-slate-500">Séances</p>
              </div>
              <div className="text-center p-4 rounded-xl bg-blue-50">
                <p className="text-2xl font-bold text-blue-600">4</p>
                <p className="text-sm text-slate-500">Chapitres</p>
              </div>
              <div className="text-center p-4 rounded-xl bg-purple-50">
                <p className="text-2xl font-bold text-purple-600">2</p>
                <p className="text-sm text-slate-500">DS prévus</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Entries */}
      <div className="space-y-4">
        {filteredEntries.map((entry) => (
          <Card key={entry.id} hover>
            <CardContent className="py-5">
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex flex-col items-center justify-center text-white shrink-0">
                  <span className="text-lg font-bold">{format(entry.date, 'd')}</span>
                  <span className="text-xs uppercase">{format(entry.date, 'MMM', { locale: fr })}</span>
                </div>
                <div className="flex-1">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold text-slate-800">{entry.matiere}</h3>
                      <p className="text-sm text-slate-500 mt-1">{entry.referenceProgram}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="success">
                        <TrendingUp size={12} className="mr-1" />
                        {entry.pourcentageAvancement}%
                      </Badge>
                      <Button variant="ghost" size="sm">
                        <Edit2 size={16} />
                      </Button>
                    </div>
                  </div>
                  <p className="text-slate-600 mt-3">{entry.contenu}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* New Entry Modal */}
      {showNewEntry && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-xl">
            <CardHeader>
              <CardTitle>Nouvelle entrée - {selectedClasse}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Contenu du cours
                </label>
                <textarea
                  rows={4}
                  value={newEntry.contenu}
                  onChange={(e) => setNewEntry({ ...newEntry, contenu: e.target.value })}
                  placeholder="Décrivez le contenu abordé pendant la séance..."
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-emerald-500 outline-none resize-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Référence programme
                </label>
                <input
                  type="text"
                  value={newEntry.referenceProgram}
                  onChange={(e) => setNewEntry({ ...newEntry, referenceProgram: e.target.value })}
                  placeholder="Ex: Chapitre 4 - Algèbre"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-emerald-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Pourcentage d'avancement: {newEntry.pourcentage}%
                </label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={newEntry.pourcentage}
                  onChange={(e) => setNewEntry({ ...newEntry, pourcentage: parseInt(e.target.value) })}
                  className="w-full accent-emerald-500"
                />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <Button variant="outline" onClick={() => setShowNewEntry(false)}>
                  Annuler
                </Button>
                <Button variant="primary" className="gap-2" onClick={() => setShowNewEntry(false)}>
                  <CheckCircle size={18} />
                  Enregistrer
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
