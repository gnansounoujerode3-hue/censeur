// Stockage des images enregistrées depuis la caméra TP-Link du portail.
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import jpeg from "jpeg-js";
import GIFEncoder from "gif-encoder-2";
import { db } from "./db/adapter.js";
import { broadcast } from "./realtime.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Dossier de stockage des GIF (volume persistant en prod).
const MEDIA_DIR = process.env.MEDIA_DIR || path.join(__dirname, "..", "media");
fs.mkdirSync(MEDIA_DIR, { recursive: true });

// Redimensionne grossièrement une image RGBA (nearest neighbour) pour alléger le GIF.
function downscale(rgba, w, h, maxW) {
  if (w <= maxW) return { data: rgba, width: w, height: h };
  const scale = maxW / w;
  const nw = maxW;
  const nh = Math.round(h * scale);
  const out = Buffer.alloc(nw * nh * 4);
  for (let y = 0; y < nh; y++) {
    const sy = Math.floor(y / scale);
    for (let x = 0; x < nw; x++) {
      const sx = Math.floor(x / scale);
      const si = (sy * w + sx) * 4;
      const di = (y * nw + x) * 4;
      out[di] = rgba[si]; out[di + 1] = rgba[si + 1];
      out[di + 2] = rgba[si + 2]; out[di + 3] = 255;
    }
  }
  return { data: out, width: nw, height: nh };
}

/**
 * Crée un GIF animé à partir d'une liste d'images JPEG (Buffers) et enregistre
 * l'événement de capture.
 * @param {object} opts { cameraId, libelle, jpegs: Buffer[], delayMs }
 * @returns {object} l'enregistrement créé
 */
export async function enregistrerCapture({ cameraId, libelle, jpegs, delayMs = 250 }) {
  if (!jpegs || jpegs.length === 0) throw new Error("Aucune image reçue.");

  // Décode la 1re image pour connaître les dimensions cibles.
  const first = jpeg.decode(jpegs[0], { useTArray: true });
  const target = downscale(first.data, first.width, first.height, 320);

  const encoder = new GIFEncoder(target.width, target.height, "neuquant", false);
  encoder.setDelay(delayMs);
  encoder.setRepeat(0); // boucle infinie
  encoder.start();

  for (const buf of jpegs) {
    try {
      const img = jpeg.decode(buf, { useTArray: true });
      const scaled = downscale(img.data, img.width, img.height, 320);
      // On force la même taille que la 1re image.
      if (scaled.width === target.width && scaled.height === target.height) {
        encoder.addFrame(scaled.data);
      }
    } catch {
      /* image illisible ignorée */
    }
  }
  encoder.finish();
  const gif = encoder.out.getData();

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const filename = `capture_${stamp}.gif`;
  fs.writeFileSync(path.join(MEDIA_DIR, filename), gif);

  const info = await db.run(
    `INSERT INTO captures (camera_id, libelle, nb_images, gif_path)
     VALUES (?, ?, ?, ?) RETURNING id`,
    [cameraId ?? null, libelle ?? null, jpegs.length, filename]
  );

  const capture = {
    id: String(info.lastInsertRowid),
    cameraId: cameraId ?? null,
    libelle: libelle ?? null,
    nbImages: jpegs.length,
    gif: filename,
    at: new Date().toISOString(),
  };

  // Diffusion temps réel : alerte le tableau de bord d'un passage suspect.
  broadcast({ type: "capture", capture, at: capture.at });

  console.log(`[surveillance] Capture ${filename} (${jpegs.length} images) @ ${libelle || cameraId || "?"}`);
  return capture;
}

export function cheminGif(filename) {
  return path.join(MEDIA_DIR, filename);
}
