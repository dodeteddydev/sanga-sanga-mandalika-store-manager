import { createApp } from "./app.ts";
import { createDatabase } from "./database.ts";

const { DATABASE_URL, APP_ORIGIN, NODE_ENV } = process.env;
if (!DATABASE_URL || !APP_ORIGIN) {
  throw new Error("DATABASE_URL dan APP_ORIGIN wajib diatur.");
}
const origin = new URL(APP_ORIGIN);
if (origin.origin !== APP_ORIGIN || (NODE_ENV === "production" && origin.protocol !== "https:")) {
  throw new Error("APP_ORIGIN harus berupa origin yang valid; produksi wajib menggunakan HTTPS.");
}
const port = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT tidak valid.");
}
const db = createDatabase(DATABASE_URL);
const app = createApp(db, APP_ORIGIN, NODE_ENV === "production");
app.listen(port, "127.0.0.1", () => console.log(`API berjalan pada 127.0.0.1:${port}`));
