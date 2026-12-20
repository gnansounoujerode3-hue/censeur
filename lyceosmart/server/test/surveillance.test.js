import { test, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

let request, app, resetDb, createUser, login, bearer, ensureSchema;

before(async () => {
  request = (await import('supertest')).default;
  const { createApp } = await import('../src/app.js');
  app = createApp();
  ({ resetDb, createUser, login, bearer, ensureSchema } = await import('./helpers.js'));
});

beforeEach(async () => {
  await ensureSchema();
  await resetDb();
  await createUser({ email: 'camera-censeur@test.bj', role: 'censeur' });
  await createUser({ email: 'camera-parent@test.bj', role: 'parent' });
  process.env.TP_LINK_CAMERA_RTSP_URL = '';
});

test('la page caméra est protégée et réservée au censeur', async () => {
  assert.equal((await request(app).get('/api/surveillance/camera/status')).status, 401);
  const parent = await login(request, app, 'camera-parent@test.bj', 'Passw0rd!');
  assert.equal((await request(app).get('/api/surveillance/camera/status').set(bearer(parent.accessToken))).status, 403);
});

test('le statut caméra ne révèle aucun secret et signale un flux non configuré', async () => {
  const censeur = await login(request, app, 'camera-censeur@test.bj', 'Passw0rd!');
  const status = await request(app).get('/api/surveillance/camera/status').set(bearer(censeur.accessToken));
  assert.equal(status.status, 200);
  assert.deepEqual(status.body.data, { model: 'TL-IPC633-A4', configured: false, protocol: null });
  const live = await request(app).get('/api/surveillance/camera/live').set(bearer(censeur.accessToken));
  assert.equal(live.status, 503);
});

test('une image non JPEG ne peut pas être ajoutée à l’historique', async () => {
  const censeur = await login(request, app, 'camera-censeur@test.bj', 'Passw0rd!');
  const response = await request(app)
    .post('/api/surveillance/camera/capture')
    .set(bearer(censeur.accessToken))
    .set('Content-Type', 'image/jpeg')
    .send(Buffer.from('not an image'));
  assert.equal(response.status, 400);
});
