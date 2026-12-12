import { PublicError } from "../../shared/public-error.ts";
import { readBody } from "../../shared/validation.ts";

export function parseLoginInput(body: unknown) {
  const { username, password } = readBody(body);
  if (typeof username !== "string" || typeof password !== "string"
    || username.length > 80 || Buffer.byteLength(password, "utf8") > 72) {
    throw new PublicError(400, "Nama pengguna atau kata sandi tidak valid.");
  }
  return { username, password };
}
