// Tests des jeux de données de rapports (calculs à partir de la base).
import { test, before, beforeEach } from "node:test";
import assert from "node:assert/strict";

let buildReport, REPORT_TYPES, db, resetDb, seedBusiness, ensureSchema;

before(async () => {
  ({ buildReport, REPORT_TYPES } = await import("../src/reports/datasets.js"));
  ({ db } = await import("../src/db/adapter.js"));
  ({ resetDb, seedBusiness, ensureSchema } = await import("./helpers.js"));
});

beforeEach(async () => {
  await ensureSchema();
  await resetDb();
  await seedBusiness();
});

test("les 4 types de rapports sont disponibles", () => {
  for (const t of ["presence-mensuelle", "ponctualite-personnel", "statistiques-acces", "synthese"]) {
    assert.ok(REPORT_TYPES.includes(t), `manque ${t}`);
  }
});

test("présence mensuelle : structure + calcul du taux", async () => {
  // 2 présents, 1 retard, 1 absent => taux = (2+1)/4 = 75%
  for (const s of ["PRESENT", "PRESENT", "RETARD", "ABSENT"]) {
    await db.run(
      `INSERT INTO presences (utilisateur_id, utilisateur_nom, utilisateur_type, date_heure, type, statut, synchro)
       VALUES ('1','ADJAKOU Koffi','eleve',?, 'ARRIVEE', ?, 1)`,
      [new Date().toISOString(), s]
    );
  }

  const ds = await buildReport("presence-mensuelle", {});
  assert.equal(ds.title, "Rapport mensuel de présence");
  assert.ok(Array.isArray(ds.columns) && ds.columns.length > 0);
  const row = ds.rows.find((r) => r[1] === "ADJAKOU Koffi");
  assert.ok(row, "la ligne de l'élève doit exister");
  assert.equal(row[6], "75%");
});

test("présence mensuelle : filtre par classe", async () => {
  const ds = await buildReport("presence-mensuelle", { classe: "2nde A" });
  assert.ok(ds.periode.includes("2nde A"));
  assert.ok(ds.rows.every((r) => r[2] === "2nde A"));
});

test("synthèse : renvoie des indicateurs non vides", async () => {
  const ds = await buildReport("synthese", {});
  assert.ok(ds.rows.length >= 3);
  const labels = ds.rows.map((r) => r[0]);
  assert.ok(labels.some((l) => /effectif/i.test(l)));
});

test("type inconnu lève une erreur", async () => {
  await assert.rejects(() => buildReport("inexistant", {}), /inconnu/i);
});
