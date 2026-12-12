import { Prisma } from "../../generated/prisma/client.ts";
import { PublicError } from "../../shared/public-error.ts";
import { parseDate, readBody } from "../../shared/validation.ts";

function parseAmount(value: unknown, allowZero: boolean): string {
  if ((typeof value !== "string" && typeof value !== "number")
    || !/^(?:0|[1-9]\d{0,12})(?:\.\d{1,2})?$/.test(String(value))
    || (!allowZero && new Prisma.Decimal(String(value)).isZero())) {
    throw new PublicError(400, "Jumlah uang tidak valid.");
  }
  return String(value);
}

function parseAccountingDate(value: unknown): Date {
  const date = parseDate(value);
  const tomorrow = new Date();
  tomorrow.setHours(0, 0, 0, 0);
  tomorrow.setDate(tomorrow.getDate() + 1);
  if (!date || date >= tomorrow) throw new PublicError(400, "Tanggal tidak valid atau berada di masa depan.");
  return date;
}

function parseDescription(value: unknown): string {
  if (typeof value !== "string" || value.trim().length > 1000) {
    throw new PublicError(400, "Keterangan tidak valid.");
  }
  return value.trim();
}

export function parseOpeningInput(body: unknown) {
  const { amount, startsAt } = readBody(body);
  return { amount: parseAmount(amount, true), startsAt: parseAccountingDate(startsAt) };
}

export function parseExpenseInput(body: unknown) {
  const { amount, occurredAt, description = "" } = readBody(body);
  return {
    amount: parseAmount(amount, false),
    occurredAt: parseAccountingDate(occurredAt),
    description: parseDescription(description),
  };
}

export function parsePurchaseInput(body: unknown) {
  const { productId, quantity, unitCost, occurredAt, description = "" } = readBody(body);
  const numericQuantity = Number(quantity);
  if (typeof productId !== "string" || !productId
    || (typeof quantity !== "string" && typeof quantity !== "number")
    || !/^[1-9]\d*$/.test(String(quantity))
    || !Number.isInteger(numericQuantity) || numericQuantity < 1 || numericQuantity > 2147483647) {
    throw new PublicError(400, "Produk atau jumlah pembelian tidak valid.");
  }
  const cost = parseAmount(unitCost, true);
  const total = new Prisma.Decimal(cost).mul(numericQuantity);
  if (total.greaterThan("9999999999999.99")) throw new PublicError(400, "Total pembelian terlalu besar.");
  return {
    productId, quantity: numericQuantity, unitCost: cost, total: total.toString(),
    occurredAt: parseAccountingDate(occurredAt),
    description: parseDescription(description),
  };
}
