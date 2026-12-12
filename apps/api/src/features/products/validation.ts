import { PublicError } from "../../shared/public-error.ts";
import { readBody } from "../../shared/validation.ts";
import type { ProductInput, ProductUpdateInput } from "./types.ts";

function validCost(value: unknown): value is string | number {
  return (typeof value === "string" || typeof value === "number")
    && /^(?:0|[1-9]\d{0,12})(?:\.\d{1,2})?$/.test(String(value));
}

export function parseProductInput(body: unknown): ProductInput {
  const { name, sku, description = "", price, costPrice, stock = 0, isPublished = false } = readBody(body);
  const numericPrice = Number(price);
  const numericStock = Number(stock);
  if (typeof name !== "string" || !name.trim() || name.trim().length > 120
    || typeof sku !== "string" || !sku.trim() || sku.trim().length > 60
    || typeof description !== "string"
    || !Number.isFinite(numericPrice) || numericPrice < 0
    || !validCost(costPrice)
    || !Number.isInteger(numericStock) || numericStock < 0
    || typeof isPublished !== "boolean") {
    throw new PublicError(400, "Data produk tidak valid.");
  }
  return {
    name: name.trim(), sku: sku.trim().toUpperCase(), description: description.trim(),
    price: numericPrice, costPrice: String(costPrice), stock: numericStock, isPublished,
  };
}

export function parseProductUpdate(body: unknown): ProductUpdateInput {
  const { name, description, price, costPrice, stock, isPublished } = readBody(body);
  const data: ProductUpdateInput = {};
  if (name !== undefined) {
    if (typeof name !== "string" || !name.trim() || name.trim().length > 120) {
      throw new PublicError(400, "Nama produk tidak valid.");
    }
    data.name = name.trim();
  }
  if (description !== undefined) {
    if (typeof description !== "string") throw new PublicError(400, "Deskripsi tidak valid.");
    data.description = description.trim();
  }
  if (price !== undefined) {
    const numericPrice = Number(price);
    if (!Number.isFinite(numericPrice) || numericPrice < 0) throw new PublicError(400, "Harga tidak valid.");
    data.price = numericPrice;
  }
  if (costPrice !== undefined) {
    if (!validCost(costPrice)) throw new PublicError(400, "Harga beli tidak valid.");
    data.costPrice = String(costPrice);
  }
  if (stock !== undefined) {
    const numericStock = Number(stock);
    if (!Number.isInteger(numericStock) || numericStock < 0) throw new PublicError(400, "Stok tidak valid.");
    data.stock = numericStock;
  }
  if (isPublished !== undefined) {
    if (typeof isPublished !== "boolean") throw new PublicError(400, "Status publikasi tidak valid.");
    data.isPublished = isPublished;
  }
  return data;
}
