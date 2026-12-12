import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { test } from "node:test";
import bcrypt from "bcryptjs";
import { createApp } from "./app.ts";
import { createDatabase } from "./database.ts";

test("login, session validation and logout", { skip: !process.env.TEST_DATABASE_URL }, async () => {
  const db = createDatabase(process.env.TEST_DATABASE_URL!);
  const username = `test-${randomUUID()}`;
  const user = await db.user.create({
    data: { name: "Pengguna Uji", username, passwordHash: await bcrypt.hash("test-password-123", 12) },
  });
  const app = createApp(db, "http://example.test", false);
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert(address && typeof address !== "string");
  const base = `http://127.0.0.1:${address.port}`;
  const login = (origin: string, password: string) => fetch(`${base}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json", origin },
    body: JSON.stringify({ username, password }),
  });

  try {
    assert.equal((await login("http://other.test", "test-password-123")).status, 403);
    assert.equal((await login("http://example.test", "salah")).status, 401);
    const invalidLogin = await login("http://example.test", "x".repeat(73));
    assert.equal(invalidLogin.status, 400);
    assert.equal((await invalidLogin.json()).message, "Nama pengguna atau kata sandi tidak valid.");
    const noSession = await fetch(`${base}/api/auth/me`);
    assert.equal(noSession.status, 401);
    assert.equal((await noSession.json()).message, "Silakan masuk terlebih dahulu.");
    const response = await login("http://example.test", "test-password-123");
    assert.equal(response.status, 200);
    const cookie = response.headers.get("set-cookie");
    assert(cookie?.includes("HttpOnly"));
    assert(cookie.includes("SameSite=Strict"));
    const sessionCookie = cookie.split(";")[0];
    assert(sessionCookie);
    const session = await db.session.findFirstOrThrow({ where: { userId: user.id } });
    assert.notEqual(session.id, sessionCookie.split("=")[1]);

    const me = await fetch(`${base}/api/auth/me`, { headers: { cookie: sessionCookie } });
    assert.equal(me.status, 200);
    assert.equal((await me.json()).user.name, "Pengguna Uji");

    const logout = await fetch(`${base}/api/auth/logout`, {
      method: "POST", headers: { origin: "http://example.test", cookie: sessionCookie },
    });
    assert.equal(logout.status, 204);
    const deletedSession = await fetch(`${base}/api/auth/me`, { headers: { cookie: sessionCookie } });
    assert.equal(deletedSession.status, 401);
    assert.equal((await deletedSession.json()).message, "Sesi berakhir. Silakan masuk kembali.");

    const secondLogin = await login("http://example.test", "test-password-123");
    const secondCookie = secondLogin.headers.get("set-cookie")?.split(";")[0];
    assert(secondCookie);
    await db.session.updateMany({ where: { userId: user.id }, data: { expiresAt: new Date(0) } });
    const expiredSession = await fetch(`${base}/api/auth/me`, { headers: { cookie: secondCookie } });
    assert.equal(expiredSession.status, 401);
    assert.equal((await expiredSession.json()).message, "Sesi berakhir. Silakan masuk kembali.");

    const unknownUser = await fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: "http://example.test" },
      body: JSON.stringify({ username: `missing-${randomUUID()}`, password: "salah" }),
    });
    assert.equal(unknownUser.status, 401);
    assert.equal((await unknownUser.json()).message, "Nama pengguna atau kata sandi salah.");
    for (let attempt = 0; attempt < 5; attempt++) {
      assert.equal((await login("http://example.test", "x".repeat(73))).status, 400);
    }
    const limited = await login("http://example.test", "x".repeat(73));
    assert.equal(limited.status, 429);
    assert.equal((await limited.json()).message, "Terlalu banyak percobaan. Coba lagi nanti.");
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    await db.user.delete({ where: { id: user.id } });
    await db.$disconnect();
  }
});
