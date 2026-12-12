import { randomBytes } from "node:crypto";
import type { PrismaClient } from "../../generated/prisma/client.ts";
import { PublicError } from "../../shared/public-error.ts";
import type { SaleInput, SalesQuery } from "./types.ts";

function salesWhere({ search, from, to }: SalesQuery) {
  return {
    ...(search ? { OR: [
      { invoiceNumber: { contains: search } },
      { customer: { name: { contains: search } } },
    ] } : {}),
    ...(from || to ? { soldAt: { ...(from ? { gte: from } : {}), ...(to ? { lt: to } : {}) } } : {}),
  };
}

export async function listSales(db: PrismaClient, query: SalesQuery) {
  const { page } = query;
  const where = salesWhere(query);
  const [sales, total] = await Promise.all([
    db.sale.findMany({
      where,
      orderBy: [{ soldAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * 20,
      take: 20,
      include: { customer: true, items: { include: { product: true } } },
    }),
    db.sale.count({ where }),
  ]);
  return { sales, page, total, pageSize: 20 };
}

export function listSalesForExport(db: PrismaClient, query: SalesQuery) {
  return db.sale.findMany({
    where: salesWhere(query),
    orderBy: [{ soldAt: "desc" }, { id: "desc" }],
    select: {
      invoiceNumber: true, soldAt: true, subtotal: true, discount: true, total: true,
      paidAmount: true, status: true, paymentMethod: true,
      customer: { select: { name: true } },
      items: {
        orderBy: { id: "asc" },
        select: { quantity: true, unitPrice: true, subtotal: true, product: { select: { name: true, sku: true } } },
      },
    },
  });
}

export async function createSale(db: PrismaClient, userId: string, input: SaleInput) {
  const { customerId, items, discount, paidAmount, paymentMethod, notes } = input;
  return db.$transaction(async (tx) => {
    const products = await tx.product.findMany({
      where: { id: { in: items.map((item) => item.productId) } },
    });
    if (products.length !== new Set(items.map((item) => item.productId)).size) {
      throw new PublicError(400, "Produk tidak ditemukan.");
    }
    let subtotal = 0;
    for (const item of items) {
      const product = products.find((candidate) => candidate.id === item.productId);
      if (!product) throw new PublicError(400, "Produk tidak ditemukan.");
      if (product.stock < item.quantity) {
        throw new PublicError(400, `Stok ${product.name} tidak mencukupi.`);
      }
      subtotal += Number(product.price) * item.quantity;
    }
    const total = Math.max(0, subtotal - discount);
    if (paidAmount > total) throw new PublicError(400, "Pembayaran tidak boleh melebihi total.");
    const status = paidAmount >= total ? "PAID" : paidAmount > 0 ? "PARTIAL" : "UNPAID";
    const dateCode = new Date().toISOString().slice(0, 10).replaceAll("-", "");
    const invoiceNumber = `INV-${dateCode}-${randomBytes(3).toString("hex").toUpperCase()}`;
    const created = await tx.sale.create({
      data: {
        invoiceNumber,
        customerId,
        soldById: userId,
        status,
        subtotal,
        discount,
        total,
        paidAmount,
        paymentMethod,
        notes: notes.trim(),
        items: {
          create: items.map((item) => {
            const product = products.find((candidate) => candidate.id === item.productId);
            if (!product) throw new Error("Produk tidak ditemukan.");
            const unitPrice = Number(product.price);
            return {
              productId: item.productId,
              quantity: item.quantity,
              unitPrice,
              unitCost: product.costPrice,
              subtotal: unitPrice * item.quantity,
            };
          }),
        },
      },
      include: { customer: true, items: { include: { product: true } } },
    });
    for (const item of items) {
      await tx.product.update({
        where: { id: item.productId },
        data: { stock: { decrement: item.quantity } },
      });
    }
    return created;
  });
}
