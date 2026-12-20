// Tests unitaires du module d'authentification (logique pure).
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  hashPassword,
  verifyPassword,
  signAccessToken,
  verifyAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
} from "../src/auth.js";

test("hashPassword produit un hash différent du clair et vérifiable", async () => {
  const hash = await hashPassword("Secret123!");
  assert.notEqual(hash, "Secret123!");
  assert.ok(await verifyPassword("Secret123!", hash));
  assert.ok(!(await verifyPassword("mauvais", hash)));
});

test("access token : signé puis vérifié contient role et sub", () => {
  const token = signAccessToken({ id: 42, role: "censeur", email: "a@b.c" });
  const payload = verifyAccessToken(token);
  assert.equal(payload.sub, 42);
  assert.equal(payload.role, "censeur");
  assert.equal(payload.email, "a@b.c");
});

test("access token invalide rejeté", () => {
  assert.throws(() => verifyAccessToken("pas.un.jwt"));
});

test("refresh token : chaque émission est unique (jti)", () => {
  const t1 = signRefreshToken({ id: 1 });
  const t2 = signRefreshToken({ id: 1 });
  assert.notEqual(t1, t2, "deux refresh tokens doivent différer (jti aléatoire)");
  assert.equal(verifyRefreshToken(t1).sub, 1);
});

test("hashToken est déterministe et masque le token", () => {
  const h1 = hashToken("abc");
  const h2 = hashToken("abc");
  assert.equal(h1, h2);
  assert.notEqual(h1, "abc");
  assert.equal(h1.length, 64); // SHA-256 hex
});
