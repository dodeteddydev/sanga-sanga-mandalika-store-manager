import { PublicError } from "../../shared/public-error.ts";
import { parsePage, readBody } from "../../shared/validation.ts";
import type { CashTransactionInput, RepaymentInput } from "./types.ts";

export function parseCashPage(value: unknown): number {
  const page = parsePage(value);
  if (!page) throw new PublicError(400, "Halaman tidak valid.");
  return page;
}

export function parseCashTransactionInput(body: unknown): CashTransactionInput {
  const { type, amount, description = "", borrowerId = null, occurredAt } = readBody(body);
  const numericAmount = Number(amount);
  if ((type !== "OWNER_WITHDRAWAL" && type !== "OWNER_LOAN")
    || !Number.isFinite(numericAmount) || numericAmount <= 0
    || typeof description !== "string"
    || (borrowerId !== null && typeof borrowerId !== "string")) {
    throw new PublicError(400, "Data pencatatan uang tidak valid.");
  }
  if (type === "OWNER_LOAN" && borrowerId === null) {
    throw new PublicError(400, "Peminjam wajib dipilih untuk pencatatan pinjaman.");
  }
  return { type, amount: numericAmount, description, borrowerId, occurredAt };
}

export function parseCashDate(value: unknown, message: string): Date {
  if (value === undefined) return new Date();
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new PublicError(400, message);
  }
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) throw new PublicError(400, message);
  return date;
}

export function parseRepaymentInput(body: unknown): RepaymentInput {
  const { amount, note = "", paidAt } = readBody(body);
  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0 || typeof note !== "string") {
    throw new PublicError(400, "Data pelunasan tidak valid.");
  }
  const date = parseCashDate(paidAt, "Tanggal pelunasan tidak valid.");
  return { amount: numericAmount, note, paidAt: date };
}
