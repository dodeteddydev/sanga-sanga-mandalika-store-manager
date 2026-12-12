import type { Request } from "express";
import { PublicError } from "../../shared/public-error.ts";
import { parseDate } from "../../shared/validation.ts";

export function parsePeriodQuery(query: Request["query"]) {
  const from = parseDate(query.start);
  const to = parseDate(query.end);
  if (!from || !to || from > to) throw new PublicError(400, "Rentang tanggal tidak valid.");
  to.setDate(to.getDate() + 1);
  return { from, to };
}
