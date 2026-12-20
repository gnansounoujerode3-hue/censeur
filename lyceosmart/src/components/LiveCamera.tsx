import { useEffect, useRef, useState } from 'react';
import { Camera, CircleAlert, LoaderCircle, Wifi } from 'lucide-react';
import { fetchAuthenticatedStream } from '../lib/api';

interface LiveCameraProps {
  onFrame?: (image: Blob) => void;
  className?: string;
}

function findMarker(bytes: Uint8Array, from: number, first: number, second: number) {
  for (let i = from; i < bytes.length - 1; i++) {
    if (bytes[i] === first && bytes[i + 1] === second) return i;
  }
  return -1;
}

/** A protected RTSP-to-JPEG stream, decoded in the browser without putting a token in the URL. */
export default function LiveCamera({ onFrame, className = '' }: LiveCameraProps) {
  const [frameUrl, setFrameUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const onFrameRef = useRef(onFrame);
  onFrameRef.current = onFrame;

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    let currentUrl: string | null = null;

    const openStream = async () => {
      try {
        setError(null);
        const response = await fetchAuthenticatedStream('/api/surveillance/camera/live', controller.signal);
        if (!response.body) throw new Error('Le navigateur ne peut pas lire le flux vidéo.');

        const reader = response.body.getReader();
        let buffer = new Uint8Array(0);
        while (active) {
          const { value, done } = await reader.read();
          if (done) break;
          if (!value?.length) continue;

          const joined = new Uint8Array(buffer.length + value.length);
          joined.set(buffer);
          joined.set(value, buffer.length);
          buffer = joined;

          let start = findMarker(buffer, 0, 0xff, 0xd8);
          while (start >= 0) {
            const end = findMarker(buffer, start + 2, 0xff, 0xd9);
            if (end < 0) {
              if (start > 0) buffer = buffer.slice(start);
              break;
            }

            const image = new Blob([buffer.slice(start, end + 2)], { type: 'image/jpeg' });
            const nextUrl = URL.createObjectURL(image);
            if (currentUrl) URL.revokeObjectURL(currentUrl);
            currentUrl = nextUrl;
            setFrameUrl(nextUrl);
            onFrameRef.current?.(image);
            buffer = buffer.slice(end + 2);
            start = findMarker(buffer, 0, 0xff, 0xd8);
          }

          // Do not let malformed camera data grow memory without bound.
          if (buffer.length > 8 * 1024 * 1024) buffer = buffer.slice(-2);
        }
        if (active) setError('Le flux vidéo s’est interrompu. Relancez la connexion.');
      } catch (cause) {
        if (!active || controller.signal.aborted) return;
        setError(cause instanceof Error ? cause.message : 'Connexion à la caméra impossible.');
      }
    };

    void openStream();
    return () => {
      active = false;
      controller.abort();
      if (currentUrl) URL.revokeObjectURL(currentUrl);
    };
  }, []);

  return (
    <div className={`relative aspect-video overflow-hidden rounded-2xl bg-slate-950 ${className}`}>
      {frameUrl ? (
        <img src={frameUrl} alt="Vue en direct du portail du lycée" className="h-full w-full object-contain" />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center text-slate-300">
          {error ? <CircleAlert size={34} className="text-amber-400" /> : <LoaderCircle size={34} className="animate-spin text-emerald-400" />}
          <p className="text-sm">{error || 'Connexion sécurisée à la caméra…'}</p>
        </div>
      )}
      {frameUrl && (
        <div className="absolute left-3 top-3 inline-flex items-center gap-2 rounded-full bg-slate-950/75 px-3 py-1.5 text-xs font-medium text-white">
          <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-red-500" /></span>
          EN DIRECT
        </div>
      )}
      <div className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full bg-slate-950/70 px-2.5 py-1 text-xs text-white/90">
        {frameUrl ? <Wifi size={13} /> : <Camera size={13} />} Portail principal
      </div>
    </div>
  );
}
