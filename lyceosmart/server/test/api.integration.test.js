// Tests d'intégration HTTP (supertest) : auth, RBAC, CRUD, pointage.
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
  await createUser({ email: "censeur@test.bj", password: "Censeur@1", role: "censeur" });
  await createUser({ email: "parent@test.bj", password: "Parent@1", role: "parent" });
});

test("GET /api/health répond ok", async () => {
  const res = await request(app).get("/api/health");
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { ok: true });
});

test("CORS autorise l'origine HTTPS de l'aperçu Arena sur le port 4000", async () => {
  const origin = "https://4000-sandbox-123abc.e2b.app";
  const res = await request(app).get("/api/health").set("Origin", origin);
  assert.equal(res.status, 200);
  assert.equal(res.headers["access-control-allow-origin"], origin);
});

test("login valide renvoie un accessToken + cookie refresh", async () => {
  const r = await login(request, app, "censeur@test.bj", "Censeur@1");
  assert.equal(r.status, 200);
  assert.ok(r.accessToken);
  assert.equal(r.user.role, "censeur");
  assert.ok(r.cookies?.some((c) => c.startsWith("lyceo_rt=")), "cookie refresh attendu");
});

test("login avec mauvais mot de passe => 401", async () => {
  const r = await login(request, app, "censeur@test.bj", "FAUX");
  assert.equal(r.status, 401);
});

test("route protégée sans token => 401", async () => {
  const res = await request(app).get("/api/auth/me");
  assert.equal(res.status, 401);
});

test("RBAC : un parent ne peut pas lister les comptes (403)", async () => {
  const r = await login(request, app, "parent@test.bj", "Parent@1");
  const res = await request(app).get("/api/admin/users").set(bearer(r.accessToken));
  assert.equal(res.status, 403);
});

test("RBAC : le censeur peut lister les comptes (200)", async () => {
  const r = await login(request, app, "censeur@test.bj", "Censeur@1");
  const res = await request(app).get("/api/admin/users").set(bearer(r.accessToken));
  assert.equal(res.status, 200);
  assert.ok(Array.isArray(res.body.users));
});

test("CRUD élève : création, lecture, refus parent", async () => {
  const censeur = await login(request, app, "censeur@test.bj", "Censeur@1");
  const parent = await login(request, app, "parent@test.bj", "Parent@1");

  // Le parent ne peut PAS créer (403)
  const refus = await request(app)
    .post("/api/data/eleves")
    .set(bearer(parent.accessToken))
    .send({ matricule: "X", nom: "X", prenom: "Y", classe: "2nde A" });
  assert.equal(refus.status, 403);

  // Le censeur crée (201)
  const create = await request(app)
    .post("/api/data/eleves")
    .set(bearer(censeur.accessToken))
    .send({ matricule: "ELV-NEW", nom: "NOUVEAU", prenom: "Test", classe: "2nde A" });
  assert.equal(create.status, 201);
  assert.equal(create.body.data.nom, "NOUVEAU");

  // On le retrouve dans la liste (lecture autorisée à tous)
  const list = await request(app).get("/api/data/eleves").set(bearer(parent.accessToken));
  assert.equal(list.status, 200);
  assert.ok(list.body.data.some((e) => e.matricule === "ELV-NEW"));
});

test("matricule en doublon => 409", async () => {
  const censeur = await login(request, app, "censeur@test.bj", "Censeur@1");
  const res = await request(app)
    .post("/api/data/eleves")
    .set(bearer(censeur.accessToken))
    .send({ matricule: "ELV-001", nom: "X", prenom: "Y", classe: "2nde A" }); // déjà seedé
  assert.equal(res.status, 409);
});

test("pointage HTTP : clé d'appareil valide => 201, présence créée", async () => {
  const res = await request(app)
    .post("/api/pointage")
    .set("X-Device-Key", "test-device-key")
    .send({ badgeUid: "BADGE-ELV-1", pointAccesId: "1" });
  assert.equal(res.status, 201);
  assert.ok(res.body.ok);
  assert.equal(res.body.presence.utilisateurNom, "ADJAKOU Koffi");
});

test("pointage HTTP : mauvaise clé d'appareil => 401", async () => {
  const res = await request(app)
    .post("/api/pointage")
    .set("X-Device-Key", "MAUVAISE")
    .send({ badgeUid: "BADGE-ELV-1" });
  assert.equal(res.status, 401);
});

test("pointage HTTP : badge inconnu => 422", async () => {
  const res = await request(app)
    .post("/api/pointage")
    .set("X-Device-Key", "test-device-key")
    .send({ badgeUid: "INCONNU" });
  assert.equal(res.status, 422);
});

test("export rapport PDF (censeur) => content-type pdf", async () => {
  const censeur = await login(request, app, "censeur@test.bj", "Censeur@1");
  const res = await request(app)
    .get("/api/data/reports/synthese?format=pdf")
    .set(bearer(censeur.accessToken));
  assert.equal(res.status, 200);
  assert.match(res.headers["content-type"], /application\/pdf/);
});
