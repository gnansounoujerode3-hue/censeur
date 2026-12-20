// Tests des fonctionnalités d'administration système (rôle admin).
import { test, before, beforeEach } from "node:test";
import assert from "node:assert/strict";

let request, app, resetDb, seedBusiness, createUser, login, bearer, ensureSchema;

before(async () => {
  request = (await import("supertest")).default;
  const { createApp } = await import("../src/app.js");
  app = createApp();
  ({ resetDb, seedBusiness, createUser, login, bearer, ensureSchema } = await import("./helpers.js"));
});

beforeEach(async () => {
  await ensureSchema();
  await resetDb();
  await seedBusiness();
  await createUser({ email: "admin@test.bj", password: "Admin@1", role: "admin", nom: "DEV", prenom: "Admin" });
  await createUser({ email: "censeur@test.bj", password: "Censeur@1", role: "censeur" });
});

async function adminToken() {
  return (await login(request, app, "admin@test.bj", "Admin@1")).accessToken;
}
async function censeurToken() {
  return (await login(request, app, "censeur@test.bj", "Censeur@1")).accessToken;
}

test("l'admin est un super-rôle : accède aux données censeur", async () => {
  const t = await adminToken();
  const res = await request(app).get("/api/data/eleves").set(bearer(t));
  assert.equal(res.status, 200);
});

test("seul l'admin accède à /api/admin/system", async () => {
  assert.equal((await request(app).get("/api/admin/system").set(bearer(await adminToken()))).status, 200);
  assert.equal((await request(app).get("/api/admin/system").set(bearer(await censeurToken()))).status, 403);
});

test("paramètres : lecture et mise à jour des seuils/canal/heure", async () => {
  const t = await adminToken();
  const put = await request(app)
    .put("/api/admin/parametres")
    .set(bearer(t))
    .send({ seuils: "2,5,8", canal: "SMS", heureLimite: "08:15" });
  assert.equal(put.status, 200);
  assert.deepEqual(put.body.data.seuils, [2, 5, 8]);
  assert.equal(put.body.data.canal, "SMS");
  assert.equal(put.body.data.heureLimite, "08:15");

  const get = await request(app).get("/api/admin/parametres").set(bearer(t));
  assert.deepEqual(get.body.data.seuils, [2, 5, 8]);
});

test("paramètres : censeur interdit (403)", async () => {
  const res = await request(app)
    .put("/api/admin/parametres")
    .set(bearer(await censeurToken()))
    .send({ seuils: "1" });
  assert.equal(res.status, 403);
});

test("badge : attribution + refus de doublon (409)", async () => {
  const t = await adminToken();
  // L'élève ELV-001 est seedé avec id connu ; on récupère son id réel.
  const eleves = await request(app).get("/api/data/eleves").set(bearer(t));
  const id = eleves.body.data[0].id;

  const ok = await request(app).put("/api/admin/badge").set(bearer(t))
    .send({ personneType: "eleve", personneId: id, badgeUid: "UID-TEST-1" });
  assert.equal(ok.status, 200);

  // Un personnel ne peut pas reprendre le même badge.
  const pers = await request(app).get("/api/data/personnel").set(bearer(t));
  const pid = pers.body.data[0].id;
  const conflit = await request(app).put("/api/admin/badge").set(bearer(t))
    .send({ personneType: "personnel", personneId: pid, badgeUid: "UID-TEST-1" });
  assert.equal(conflit.status, 409);
});

test("les anciennes routes biométriques ne sont plus exposées", async () => {
  const t = await adminToken();
  const res = await request(app).get("/api/admin/biometrie/eleve/1").set(bearer(t));
  assert.equal(res.status, 404);
});

test("enrôlement : une borne rapporte un badge, l'admin le récupère", async () => {
  const t = await adminToken();
  await request(app).post("/api/pointage/scan").set("X-Device-Key", "test-device-key")
    .send({ badgeUid: "SCAN-XYZ" });
  const res = await request(app).get("/api/admin/scan/dernier").set(bearer(t));
  assert.equal(res.body.data.badgeUid, "SCAN-XYZ");
});

test("garde-fou : impossible de supprimer un autre admin s'il est le dernier ACTIF", async () => {
  // Scénario : admin1 (requérant, actif) + admin2 (actif). On vérifie qu'on ne
  // peut pas supprimer admin1 lui-même (propre compte) ni laisser 0 admin.
  // Ici on teste via le compteur : admin1 supprime admin2 (autorisé, il reste admin1),
  // puis toute tentative de supprimer le dernier admin actif est bloquée.
  const t = await adminToken();
  await createUser({ email: "admin2@test.bj", password: "Admin@2", role: "admin", nom: "DEV2", prenom: "B" });
  const u2 = (await login(request, app, "admin2@test.bj", "Admin@2")).accessToken;

  const users = await request(app).get("/api/admin/users").set(bearer(t));
  const admin1 = users.body.users.find((u) => u.email === "admin@test.bj");

  // admin2 supprime admin1 -> autorisé (admin2 reste comme admin actif).
  const okDelete = await request(app).delete(`/api/admin/users/${admin1.id}`).set(bearer(u2));
  assert.equal(okDelete.status, 200);

  // Désormais admin2 est le seul admin actif : il ne peut pas se supprimer.
  const users2 = await request(app).get("/api/admin/users").set(bearer(u2));
  const admin2 = users2.body.users.find((u) => u.email === "admin2@test.bj");
  const refus = await request(app).delete(`/api/admin/users/${admin2.id}`).set(bearer(u2));
  assert.equal(refus.status, 400); // bloqué (propre compte / dernier admin)
});

test("garde-fou : auto-suppression de son propre compte refusée", async () => {
  const t = await adminToken();
  const users = await request(app).get("/api/admin/users").set(bearer(t));
  const me = users.body.users.find((u) => u.email === "admin@test.bj");
  const res = await request(app).delete(`/api/admin/users/${me.id}`).set(bearer(t));
  assert.equal(res.status, 400);
  assert.match(res.body.error, /propre compte/i);
});

test("garde-fou : impossible de rétrograder le dernier admin", async () => {
  const t = await adminToken();
  const users = await request(app).get("/api/admin/users").set(bearer(t));
  const admin = users.body.users.find((u) => u.role === "admin");
  const res = await request(app).put(`/api/admin/users/${admin.id}`).set(bearer(t))
    .send({ role: "censeur" });
  assert.equal(res.status, 400);
});

test("un second admin permet de supprimer le premier", async () => {
  const t = await adminToken();
  await createUser({ email: "admin2@test.bj", password: "Admin@2", role: "admin", nom: "DEV2", prenom: "B" });
  const users = await request(app).get("/api/admin/users").set(bearer(t));
  const first = users.body.users.find((u) => u.email === "admin2@test.bj");
  const res = await request(app).delete(`/api/admin/users/${first.id}`).set(bearer(t));
  assert.equal(res.status, 200);
});

test("censeur ne peut pas créer un admin (403)", async () => {
  const res = await request(app).post("/api/admin/users").set(bearer(await censeurToken()))
    .send({ email: "x@y.bj", password: "Test1234", role: "admin", nom: "X", prenom: "Y" });
  assert.equal(res.status, 403);
});

// ----- Cloisonnement censeur vs admin -----

test("le censeur ne voit PAS les comptes admin dans la liste", async () => {
  const res = await request(app).get("/api/admin/users").set(bearer(await censeurToken()));
  assert.equal(res.status, 200);
  assert.ok(!res.body.users.some((u) => u.role === "admin"), "aucun admin ne doit apparaître");
});

test("l'admin voit bien tous les comptes (dont les admins)", async () => {
  const res = await request(app).get("/api/admin/users").set(bearer(await adminToken()));
  assert.ok(res.body.users.some((u) => u.role === "admin"));
});

test("le censeur ne peut PAS modifier un compte admin (403)", async () => {
  const t = await adminToken();
  const users = await request(app).get("/api/admin/users").set(bearer(t));
  const admin = users.body.users.find((u) => u.role === "admin");
  const res = await request(app).put(`/api/admin/users/${admin.id}`)
    .set(bearer(await censeurToken())).send({ nom: "PIRATE" });
  assert.equal(res.status, 403);
});

test("le censeur ne peut PAS supprimer un compte admin (403)", async () => {
  const t = await adminToken();
  const users = await request(app).get("/api/admin/users").set(bearer(t));
  const admin = users.body.users.find((u) => u.role === "admin");
  const res = await request(app).delete(`/api/admin/users/${admin.id}`).set(bearer(await censeurToken()));
  assert.equal(res.status, 403);
});

// ----- Cloisonnement des UID de badges -----

test("le censeur ne voit PAS le badgeUid des élèves", async () => {
  const res = await request(app).get("/api/data/eleves").set(bearer(await censeurToken()));
  assert.equal(res.status, 200);
  assert.ok(res.body.data.every((e) => e.badgeUid === undefined), "badgeUid doit être masqué");
});

test("l'admin voit le badgeUid des élèves", async () => {
  const t = await adminToken();
  // ELV-001 est seedé avec badge_uid 'BADGE-ELV-1'
  const res = await request(app).get("/api/data/eleves").set(bearer(t));
  const e = res.body.data.find((x) => x.matricule === "ELV-001");
  assert.equal(e.badgeUid, "BADGE-ELV-1");
});

test("le censeur ne peut PAS modifier le badge d'un élève", async () => {
  const cens = await censeurToken();
  const admin = await adminToken();
  const list = await request(app).get("/api/data/eleves").set(bearer(admin));
  const id = list.body.data.find((x) => x.matricule === "ELV-001").id;

  // Le censeur tente de changer le badge -> doit être ignoré (pas d'erreur, mais inchangé).
  await request(app).put(`/api/data/eleves/${id}`).set(bearer(cens))
    .send({ badgeUid: "HACK-123", nom: "ADJAKOU" });

  const after = await request(app).get("/api/data/eleves").set(bearer(admin));
  const e = after.body.data.find((x) => x.id === id);
  assert.equal(e.badgeUid, "BADGE-ELV-1", "le badge ne doit pas avoir changé");
});

test("le censeur ne voit PAS le badgeUid du personnel", async () => {
  const res = await request(app).get("/api/data/personnel").set(bearer(await censeurToken()));
  assert.ok(res.body.data.every((p) => p.badgeUid === undefined));
});
