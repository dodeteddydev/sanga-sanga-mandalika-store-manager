import type { PrismaClient } from "../../generated/prisma/client.ts";
import { PublicError } from "../../shared/public-error.ts";
import type { ProductInput, ProductUpdateInput } from "./types.ts";

export async function listProducts(db: PrismaClient, page: number, search: string) {
  const where = search ? { OR: [{ name: { contains: search } }, { sku: { contains: search } }] } : {};
  const [products, total] = await Promise.all([
    db.product.findMany({ where, orderBy: [{ name: "asc" }, { id: "asc" }], skip: (page - 1) * 20, take: 20 }),
    db.product.count({ where }),
  ]);
  return { products, page, total, pageSize: 20 };
}

export async function createProduct(db: PrismaClient, input: ProductInput) {
  try {
    return await db.product.create({ data: input });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      throw new PublicError(409, "SKU produk sudah digunakan.");
    }
    throw error;
  }
}

export function updateProduct(db: PrismaClient, id: string, input: ProductUpdateInput) {
  return db.product.update({ where: { id }, data: input });
}

export function listPublicProducts(db: PrismaClient) {
  return db.product.findMany({
    where: { isPublished: true, stock: { gt: 0 } },
    orderBy: { name: "asc" },
    select: { id: true, name: true, sku: true, description: true, price: true, stock: true },
  });
}
