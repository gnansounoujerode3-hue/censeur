// Tests du pipeline de pointage (résolution badge, statut, refus, alertes).
import { test, before, beforeEach } from "node:test";
import assert from "node:assert/strict";

let resoudreBadge, enregistrerPointage, db, resetDb, seedBusiness, ensureSchema;

before(async () => {
  ({ resoudreBadge, enregistrerPointage } = await import("../src/pointage.js"));
  ({ db } = await import("../src/db/adapter.js"));
  ({ resetDb, seedBusiness, ensureSchema } = await import("./helpers.js"));
});

beforeEach(async () => {
  await ensureSchema();
  await resetDb();
  await seedBusiness();
});

test("resoudreBadge identifie un élève", async () => {
  const r = await resoudreBadge("BADGE-ELV-1");
  assert.equal(r.type, "eleve");
  assert.equal(r.nom, "ADJAKOU Koffi");
});

test("resoudreBadge identifie le personnel", async () => {
  const r = await resoudreBadge("BADGE-PERS-1");
  assert.equal(r.type, "personnel");
});

test("resoudreBadge renvoie null pour un badge inconnu", async () => {
  assert.equal(await resoudreBadge("INCONNU"), null);
});

test("pointage avant l'heure limite => PRESENT", async () => {
  const res = await enregistrerPointage({
    badgeUid: "BADGE-ELV-1",
    dateHeure: "2026-06-10T07:30:00.000Z",
  });
  assert.ok(res.ok);
  assert.equal(res.presence.statut, "PRESENT");
  assert.equal(res.presence.type, "ARRIVEE");
});

test("pointage après l'heure limite => RETARD", async () => {
  const res = await enregistrerPointage({
    badgeUid: "BADGE-ELV-1",
    dateHeure: "2026-06-10T08:30:00.000Z",
  });
  assert.ok(res.ok);
  assert.equal(res.presence.statut, "RETARD");
});

test("badge inconnu => refus, aucune présence créée", async () => {
  const res = await enregistrerPointage({ badgeUid: "INCONNU" });
  assert.ok(!res.ok);
  assert.match(res.refus, /inconnu/i);
  const count = Number((await db.get("SELECT COUNT(*) c FROM presences", [])).c);
  assert.equal(count, 0);
});

test("le pointage insère bien la présence en base et met à jour le point d'accès", async () => {
  // On récupère l'id réel du point d'accès (l'autoincrement n'est pas remis à 1 entre les tests).
  const point = await db.get("SELECT * FROM points_acces ORDER BY id LIMIT 1", []);
  await enregistrerPointage({ badgeUid: "BADGE-ELV-1", pointAccesId: String(point.id) });
  const p = await db.get("SELECT * FROM presences ORDER BY id DESC LIMIT 1", []);
  assert.equal(p.utilisateur_nom, "ADJAKOU Koffi");
  assert.equal(p.point_acces_nom, "Entrée Principale");
  const pa = await db.get("SELECT dernier_evenement FROM points_acces WHERE id = ?", [point.id]);
  assert.ok(pa.dernier_evenement, "dernier_evenement doit être renseigné");
});
