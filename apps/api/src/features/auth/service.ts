import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import type { PrismaClient } from "../../generated/prisma/client.ts";
import { PublicError } from "../../shared/public-error.ts";
import { hashToken } from "./session.ts";

const sessionDurationMs = 7 * 24 * 60 * 60 * 1000;
const dummyHash = bcrypt.hashSync("not-a-real-user-password", 12);

export async function login(db: PrismaClient, username: string, password: string) {
  const user = await db.user.findUnique({ where: { username: username.trim().toLowerCase() } });
  const matches = await bcrypt.compare(password, user?.passwordHash ?? dummyHash);
  if (!user || !matches) throw new PublicError(401, "Nama pengguna atau kata sandi salah.");

  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + sessionDurationMs);
  await db.session.create({ data: { id: hashToken(token), userId: user.id, expiresAt } });
  return { token, expiresAt, user: { id: user.id, name: user.name, username: user.username } };
}

export async function getSessionUser(db: PrismaClient, token: unknown) {
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) {
    throw new PublicError(401, "Silakan masuk terlebih dahulu.");
  }
  const session = await db.session.findUnique({
    where: { id: hashToken(token) },
    include: { user: true },
  });
  if (!session || session.expiresAt <= new Date()) {
    throw new PublicError(401, "Sesi berakhir. Silakan masuk kembali.");
  }
  return { id: session.user.id, name: session.user.name, username: session.user.username };
}

export async function logout(db: PrismaClient, token: unknown) {
  if (typeof token === "string" && /^[a-f0-9]{64}$/.test(token)) {
    await db.session.deleteMany({ where: { id: hashToken(token) } });
  }
}
