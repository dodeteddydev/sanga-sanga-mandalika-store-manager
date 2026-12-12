import { PublicError } from "../../shared/public-error.ts";
import { readBody } from "../../shared/validation.ts";
import type { CustomerInput } from "./types.ts";

export function parseCustomerInput(body: unknown): CustomerInput {
  const { name, phone, address = "", type, notes = "" } = readBody(body);
  if (typeof name !== "string" || !name.trim() || name.trim().length > 100
    || typeof phone !== "string" || !/^[+0-9][0-9 -]{7,29}$/.test(phone.trim())
    || (type !== "REGULAR" && type !== "RESELLER")
    || typeof address !== "string" || typeof notes !== "string") {
    throw new PublicError(400, "Data pembeli tidak valid.");
  }
  return { name: name.trim(), phone: phone.trim(), address: address.trim(), type, notes: notes.trim() };
}
