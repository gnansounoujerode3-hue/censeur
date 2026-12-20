// Tests du moteur d'alertes sur seuil d'absences.
import { test, before, beforeEach } from "node:test";
import assert from "node:assert/strict";

let verifierSeuilsAbsences, db, resetDb, seedBusiness, ensureSchema;

before(async () => {
  ({ verifierSeuilsAbsences } = await import("../src/alertEngine.js"));
  ({ db } = await import("../src/db/adapter.js"));
  ({ resetDb, seedBusiness, ensureSchema } = await import("./helpers.js"));
});

beforeEach(async () => {
  await ensureSchema();
  await resetDb();
  await seedBusiness();
});

async function ajouterAbsences(nom, id, n) {
  for (let i = 0; i < n; i++) {
    await db.run(
      `INSERT INTO presences (utilisateur_id, utilisateur_nom, utilisateur_type, date_heure, type, statut, synchro)
       VALUES (?, ?, 'eleve', ?, 'ARRIVEE', 'ABSENT', 1)`,
      [String(id), nom, new Date(Date.now() - i * 86400000).toISOString()]
    );
  }
}

test("aucune alerte si sous le seuil", async () => {
  await ajouterAbsences("ADJAKOU Koffi", 1, 2); // seuil = 3
  const res = await verifierSeuilsAbsences();
  assert.equal(res.crees.length, 0);
});

test("alerte créée quand le seuil est franchi", async () => {
  await ajouterAbsences("ADJAKOU Koffi", 1, 3);
  const res = await verifierSeuilsAbsences();
  assert.equal(res.crees.length, 1);
  assert.equal(res.crees[0].seuil, 3);
  const alerte = await db.get("SELECT * FROM alertes WHERE origine='AUTO'", []);
  assert.ok(alerte);
  assert.equal(alerte.seuil, 3);
});

test("idempotence : un 2e passage ne recrée pas la même alerte", async () => {
  await ajouterAbsences("ADJAKOU Koffi", 1, 3);
  await verifierSeuilsAbsences();
  const res2 = await verifierSeuilsAbsences();
  assert.equal(res2.crees.length, 0);
  const total = Number((await db.get("SELECT COUNT(*) c FROM alertes WHERE origine='AUTO'", [])).c);
  assert.equal(total, 1);
});

test("franchir un seuil supérieur génère une nouvelle alerte", async () => {
  await ajouterAbsences("ADJAKOU Koffi", 1, 3);
  await verifierSeuilsAbsences();          // seuil 3
  await ajouterAbsences("ADJAKOU Koffi", 1, 3);  // total 6
  const res = await verifierSeuilsAbsences(); // seuil 6
  assert.equal(res.crees.length, 1);
  assert.equal(res.crees[0].seuil, 6);
});
