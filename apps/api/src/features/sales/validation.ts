import type { Request } from "express";
import { PublicError } from "../../shared/public-error.ts";
import { parseDate, readBody } from "../../shared/validation.ts";
import type { SaleInput, SalesQuery } from "./types.ts";

export function parseSalesQuery(query: Request["query"]): SalesQuery {
  const page = query.page === undefined ? 1 : Number(query.page);
  const search = typeof query.search === "string" ? query.search.trim() : "";
  const start = query.start;
  const end = query.end;
  const from = start === undefined || start === "" ? null : parseDate(start);
  const to = end === undefined || end === "" ? null : parseDate(end);
  if (!Number.isSafeInteger(page) || page < 1 || page > 1000000
    || (start && !from) || (end && !to) || (from && to && from > to)
    || search.length > 100) {
    throw new PublicError(400, "Halaman atau rentang tanggal tidak valid.");
  }
  if (to) to.setDate(to.getDate() + 1);
  return { page, search, from, to };
}

export function parseSalesExportQuery(query: Request["query"]) {
  const parsed = parseSalesQuery(query);
  if (!parsed.from || !parsed.to || typeof query.start !== "string" || typeof query.end !== "string") {
    throw new PublicError(400, "Pilih tanggal awal dan akhir untuk ekspor.");
  }
  return { ...parsed, start: query.start, end: query.end };
}

export function parseSaleInput(body: unknown): SaleInput {
  const { customerId = null, items, discount = 0, paidAmount = 0, paymentMethod, notes = "" } = readBody(body);
  if (!Array.isArray(items) || items.length === 0 || items.length > 100
    || (paymentMethod !== "CASH" && paymentMethod !== "TRANSFER")
    || typeof notes !== "string"
    || (customerId !== null && typeof customerId !== "string")) {
    throw new PublicError(400, "Data penjualan tidak valid.");
  }
  const numericDiscount = Number(discount);
  const numericPaid = Number(paidAmount);
  if (!Number.isFinite(numericDiscount) || numericDiscount < 0
    || !Number.isFinite(numericPaid) || numericPaid < 0) {
    throw new PublicError(400, "Diskon atau pembayaran tidak valid.");
  }
  const parsedItems: { productId: string; quantity: number }[] = [];
  for (const item of items) {
    if (typeof item !== "object" || item === null
      || typeof item.productId !== "string"
      || !Number.isInteger(item.quantity) || item.quantity < 1
      || item.quantity > 100000) {
      throw new PublicError(400, "Item penjualan tidak valid.");
    }
    parsedItems.push({ productId: item.productId, quantity: item.quantity });
  }
  return { customerId, items: parsedItems, discount: numericDiscount, paidAmount: numericPaid, paymentMethod, notes };
}
