import { useEffect, useRef, useState } from 'react';
import { Camera, Clock, ImagePlus, RefreshCw, ShieldCheck, Trash2, Video } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import LiveCamera from '../../components/LiveCamera';
import {
  fetchCameraStatus, fetchCaptures, captureGifUrl, sauvegarderCaptureCamera, supprimerCapture,
  type CameraStatus, type Capture,
} from '../../lib/data';
import { useApiData } from '../../lib/useApiData';
import { useRealtime } from '../../lib/useRealtime';

function GifCapture({ id }: { id: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    let revoked: string | null = null;
    captureGifUrl(id).then((u) => { revoked = u; setUrl(u); }).catch(() => setErr(true));
    return () => { if (revoked) URL.revokeObjectURL(revoked); };
  }, [id]);
  if (err) return <div className="h-40 flex items-center justify-center bg-slate-100 text-slate-400 text-sm">Image indisponible</div>;
  if (!url) return <div className="h-40 flex items-center justify-center bg-slate-100 text-slate-400 text-sm">Chargement…</div>;
  return <img src={url} alt="Photo du portail" className="h-40 w-full object-cover" />;
}

export default function Surveillance() {
  const { data, loading, error, reload } = useApiData(fetchCaptures, []);
  const { data: camera } = useApiData<CameraStatus>(fetchCameraStatus, []);
  const { events } = useRealtime();
  const currentFrame = useRef<Blob | null>(null);
  const [toDelete, setToDelete] = useState<Capture | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [streamKey, setStreamKey] = useState(0);
  const captures = data ?? [];

  useEffect(() => {
    if (events.some((e) => e.type === 'capture')) reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events]);

  const saveFrame = async () => {
    if (!currentFrame.current) {
      setNotice('Aucune image reçue de la caméra pour le moment.');
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      await sauvegarderCaptureCamera(currentFrame.current);
      setNotice('Photo du portail enregistrée dans l’historique.');
      reload();
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : 'Échec de l’enregistrement de la photo.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await supprimerCapture(toDelete.id);
      setToDelete(null);
      reload();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-800">
            <Video className="text-emerald-600" /> Surveillance du portail
          </h1>
          <p className="mt-1 text-slate-500">Vue en direct et photos conservées par LycéoSmart — caméra TP-Link TL-IPC633-A4.</p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-800">
          <ShieldCheck size={17} /> Accès réservé au personnel autorisé
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,0.8fr)]">
        <Card className="overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 font-semibold text-slate-800"><Camera size={18} className="text-emerald-600" /> Portail principal</h2>
              <p className="mt-1 text-xs text-slate-500">Le flux passe par le serveur, sans exposer l’adresse ni le mot de passe de la caméra.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={() => { currentFrame.current = null; setStreamKey((n) => n + 1); }}>
                <RefreshCw size={15} /> Reconnecter
              </Button>
              <Button size="sm" disabled={!camera?.configured || saving} onClick={saveFrame}>
                <ImagePlus size={15} /> {saving ? 'Enregistrement…' : 'Enregistrer une photo'}
              </Button>
            </div>
          </div>
          <CardContent className="space-y-3 p-4">
            {camera?.configured ? (
              <LiveCamera key={streamKey} onFrame={(image) => { currentFrame.current = image; }} />
            ) : (
              <div className="flex aspect-video flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-8 text-center">
                <Camera size={36} className="mb-3 text-slate-400" />
                <h3 className="font-semibold text-slate-700">Caméra non configurée</h3>
                <p className="mt-2 max-w-xl text-sm text-slate-500">
                  Le serveur doit être relié au réseau de la caméra et recevoir son URL RTSP dans la variable secrète
                  <code className="mx-1 rounded bg-slate-200 px-1.5 py-0.5 text-xs">TP_LINK_CAMERA_RTSP_URL</code>.
                  Le relais vidéo nécessite également FFmpeg.
                </p>
              </div>
            )}
            {notice && <p role="status" className="text-sm text-slate-600">{notice}</p>}
            {camera?.configured && <p className="text-xs text-slate-400">Connexion {camera.protocol || 'caméra'} · La capture manuelle enregistre l’image affichée dans l’historique.</p>}
          </CardContent>
        </Card>

        <Card>
          <div className="border-b border-slate-100 p-4">
            <h2 className="flex items-center gap-2 font-semibold text-slate-800"><Clock size={18} className="text-emerald-600" /> Historique récent</h2>
            <p className="mt-1 text-sm text-slate-500">Photos enregistrées depuis la plateforme</p>
          </div>
          <CardContent className="p-4">
            {!loading && !error && captures.length === 0 && (
              <div className="py-10 text-center text-slate-400">
                <ImagePlus size={30} className="mx-auto mb-2" />
                <p className="text-sm">Aucune photo enregistrée pour le moment.</p>
              </div>
            )}
            {loading && <p className="py-8 text-center text-sm text-slate-400">Chargement des photos…</p>}
            {error && <p className="py-8 text-center text-sm text-red-600">Impossible de charger l’historique : {error}</p>}
            {captures.length > 0 && (
              <div className="max-h-[560px] space-y-3 overflow-y-auto pr-1">
                {captures.map((capture) => (
                  <div key={capture.id} className="overflow-hidden rounded-xl border border-slate-100">
                    <div className="relative">
                      <GifCapture id={capture.id} />
                      {!capture.vue && <span className="absolute left-2 top-2"><Badge variant="danger">Nouveau</Badge></span>}
                    </div>
                    <div className="flex items-center justify-between gap-3 p-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-800">{capture.libelle || 'Portail du lycée'}</p>
                        <p className="text-xs text-slate-500">{format(new Date(capture.dateHeure), "d MMM yyyy · HH:mm:ss", { locale: fr })}</p>
                      </div>
                      <button onClick={() => setToDelete(capture)} className="rounded-lg p-2 text-red-500 hover:bg-red-50" title="Supprimer la photo" aria-label="Supprimer la photo">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        La capture automatique à chaque passage dépendra de la prise en charge des événements ou de la détection de mouvement par la caméra. La version actuelle affiche le direct et permet d’enregistrer une photo depuis la plateforme.
      </div>

      <ConfirmDialog
        open={!!toDelete}
        message={`Supprimer cette photo du ${toDelete ? format(new Date(toDelete.dateHeure), 'dd/MM HH:mm') : ''} ?`}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
