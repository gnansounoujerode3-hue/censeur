// Métriques Prometheus minimalistes (sans dépendance externe).
// Expose un compteur de requêtes HTTP, des histogrammes simplifiés et
// quelques jauges process. Format texte d'exposition Prometheus.

const counters = new Map(); // clé "name|labels" -> nombre
let httpInFlight = 0;

function key(name, labels) {
  const l = Object.entries(labels || {})
    .map(([k, v]) => `${k}="${String(v).replace(/"/g, "")}"`)
    .join(",");
  return l ? `${name}{${l}}` : name;
}

export function incr(name, labels, by = 1) {
  const k = key(name, labels);
  counters.set(k, (counters.get(k) || 0) + by);
}

// Middleware Express : compte les requêtes et leur statut.
export function metricsMiddleware(req, res, next) {
  httpInFlight++;
  res.on("finish", () => {
    httpInFlight--;
    // On limite la cardinalité : on n'étiquette pas le chemin complet.
    const route = req.baseUrl || (req.path.split("/").slice(0, 3).join("/") || "/");
    incr("lyceo_http_requests_total", { method: req.method, status: res.statusCode, route });
  });
  next();
}

// Rendu au format d'exposition Prometheus.
export function renderMetrics() {
  const lines = [];
  const mem = process.memoryUsage();

  lines.push("# HELP lyceo_http_requests_total Nombre total de requêtes HTTP.");
  lines.push("# TYPE lyceo_http_requests_total counter");
  for (const [k, v] of counters) lines.push(`${k} ${v}`);

  lines.push("# HELP lyceo_http_in_flight Requêtes HTTP en cours de traitement.");
  lines.push("# TYPE lyceo_http_in_flight gauge");
  lines.push(`lyceo_http_in_flight ${httpInFlight}`);

  lines.push("# HELP lyceo_process_resident_memory_bytes Mémoire résidente (RSS).");
  lines.push("# TYPE lyceo_process_resident_memory_bytes gauge");
  lines.push(`lyceo_process_resident_memory_bytes ${mem.rss}`);

  lines.push("# HELP lyceo_process_uptime_seconds Temps de fonctionnement du process.");
  lines.push("# TYPE lyceo_process_uptime_seconds gauge");
  lines.push(`lyceo_process_uptime_seconds ${Math.round(process.uptime())}`);

  return lines.join("\n") + "\n";
}
