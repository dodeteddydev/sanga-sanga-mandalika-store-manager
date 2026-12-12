import type { PrismaClient } from "../../generated/prisma/client.ts";
import { PublicError } from "../../shared/public-error.ts";
import type { CustomerInput } from "./types.ts";

export async function listCustomers(db: PrismaClient, page: number, search: string) {
  const where = search ? { OR: [{ name: { contains: search } }, { phone: { contains: search } }] } : {};
  const [customers, total] = await Promise.all([
    db.customer.findMany({ where, orderBy: [{ name: "asc" }, { id: "asc" }], skip: (page - 1) * 20, take: 20 }),
    db.customer.count({ where }),
  ]);
  return { customers, page, total, pageSize: 20 };
}

export async function createCustomer(db: PrismaClient, input: CustomerInput) {
  try {
    return await db.customer.create({ data: input });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      throw new PublicError(409, "Nomor telepon pembeli sudah tercatat.");
    }
    throw error;
  }
}
