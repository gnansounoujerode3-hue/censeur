// Coordination de la capture d'un badge RFID lors de son attribution depuis
// l'interface d'administration. Une borne envoie alors l'UID sans créer de présence.
let captureBadge = { actif: false, expire: 0 };
const CAPTURE_MS = 60_000;

export function activerCaptureBadge() {
  captureBadge = { actif: true, expire: Date.now() + CAPTURE_MS };
}

export function desactiverCaptureBadge() {
  captureBadge = { actif: false, expire: 0 };
}

export function captureBadgeActive() {
  if (captureBadge.actif && Date.now() > captureBadge.expire) {
    desactiverCaptureBadge();
  }
  return captureBadge.actif;
}
