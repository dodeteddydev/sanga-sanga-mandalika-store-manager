import type { Request } from "express";
import { PublicError } from "./public-error.ts";

export function parseDate(value: unknown): Date | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00`);
  return !Number.isNaN(date.getTime()) && date.getFullYear() === Number(value.slice(0, 4))
    && date.getMonth() + 1 === Number(value.slice(5, 7))
    && date.getDate() === Number(value.slice(8, 10)) ? date : null;
}

export function parsePage(value: unknown): number | null {
  if (value === undefined) return 1;
  if (typeof value !== "string" || !/^[1-9]\d{0,6}$/.test(value)) return null;
  const page = Number(value);
  return page <= 1000000 ? page : null;
}

export function parseDirectoryQuery(query: Request["query"]) {
  const page = parsePage(query.page);
  const search = typeof query.search === "string" ? query.search.trim() : "";
  if (!page || search.length > 100 || (query.search !== undefined && typeof query.search !== "string")) {
    throw new PublicError(400, "Halaman atau pencarian tidak valid.");
  }
  return { page, search };
}

export function readBody(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}
