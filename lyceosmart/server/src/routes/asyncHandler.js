// Enveloppe les handlers async d'Express pour capturer les rejets de promesse
// et les transmettre au middleware d'erreur (évite les crashs silencieux).
export const ah = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
