import { input, password } from "@inquirer/prompts";
import bcrypt from "bcryptjs";
import { createDatabase } from "./database.ts";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL wajib diatur.");

const name = (await input({ message: "Nama:", required: true })).trim();
const username = (await input({ message: "Nama pengguna:", required: true })).trim().toLowerCase();
const secret = await password({ message: "Kata sandi (minimal 12 karakter):", mask: "*" });
if (!name || name.length > 100 || !/^[a-z0-9._-]{3,80}$/.test(username)
  || secret.length < 12 || Buffer.byteLength(secret, "utf8") > 72) {
  throw new Error("Nama, nama pengguna, atau kata sandi tidak valid.");
}
const confirmation = await password({ message: "Ulangi kata sandi:", mask: "*" });
if (secret !== confirmation) throw new Error("Kata sandi tidak cocok.");

const db = createDatabase(databaseUrl);
try {
  await db.user.create({ data: { name, username, passwordHash: await bcrypt.hash(secret, 12) } });
  console.log("Pengguna berhasil dibuat.");
} finally {
  await db.$disconnect();
}
