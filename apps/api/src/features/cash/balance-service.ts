import { Prisma } from "../../generated/prisma/client.ts";
import type { PrismaClient } from "../../generated/prisma/client.ts";
import { PublicError } from "../../shared/public-error.ts";
import type { parseExpenseInput, parseOpeningInput, parsePurchaseInput } from "./balance-validation.ts";

function dateOnly(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export async function getBalance(db: PrismaClient) {
  return db.$transaction(async (tx) => {
    const opening = await tx.cashOpening.findUnique({ where: { id: 1 } });
    if (!opening) return { opening: null, balance: null };
    const tomorrow = new Date();
    tomorrow.setHours(0, 0, 0, 0);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const period = { gte: opening.startsAt, lt: tomorrow };
    const [sales, repayments, withdrawals, expenses, purchases] = await Promise.all([
      tx.sale.aggregate({ where: { soldAt: period }, _sum: { paidAmount: true } }),
      tx.cashRepayment.aggregate({ where: { paidAt: period }, _sum: { amount: true } }),
      tx.cashTransaction.aggregate({ where: { occurredAt: period }, _sum: { amount: true } }),
      tx.operatingExpense.aggregate({ where: { occurredAt: period }, _sum: { amount: true } }),
      tx.stockPurchase.aggregate({ where: { occurredAt: period }, _sum: { total: true } }),
    ]);
    const incomingSales = sales._sum.paidAmount ?? new Prisma.Decimal(0);
    const returnedLoans = repayments._sum.amount ?? new Prisma.Decimal(0);
    const ownerOut = withdrawals._sum.amount ?? new Prisma.Decimal(0);
    const expenseOut = expenses._sum.amount ?? new Prisma.Decimal(0);
    const purchaseOut = purchases._sum.total ?? new Prisma.Decimal(0);
    const balance = opening.amount.plus(incomingSales).plus(returnedLoans)
      .minus(ownerOut).minus(expenseOut).minus(purchaseOut);
    return {
      opening: { ...opening, startsOn: dateOnly(opening.startsAt) },
      balance: balance.toString(),
      totals: {
        sales: incomingSales.toString(), repayments: returnedLoans.toString(),
        ownerOut: ownerOut.toString(), expenses: expenseOut.toString(), purchases: purchaseOut.toString(),
      },
    };
  });
}

export function setOpening(db: PrismaClient, userId: string, input: ReturnType<typeof parseOpeningInput>) {
  return db.cashOpening.upsert({
    where: { id: 1 },
    create: { id: 1, ...input, updatedById: userId },
    update: { ...input, updatedById: userId },
  });
}

export function createExpense(db: PrismaClient, userId: string, input: ReturnType<typeof parseExpenseInput>) {
  return db.operatingExpense.create({ data: { ...input, createdById: userId } });
}

export async function createPurchase(db: PrismaClient, userId: string, input: ReturnType<typeof parsePurchaseInput>) {
  return db.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM Product WHERE id = ${input.productId} FOR UPDATE`;
    if (!locked.length) throw new PublicError(400, "Produk tidak ditemukan.");
    const product = await tx.product.findUniqueOrThrow({ where: { id: input.productId } });
    if (product.stock > 2147483647 - input.quantity) throw new PublicError(400, "Jumlah stok terlalu besar.");
    const latest = await tx.stockPurchase.findFirst({
      where: { productId: input.productId },
      orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }],
      select: { occurredAt: true },
    });
    const purchase = await tx.stockPurchase.create({
      data: { ...input, createdById: userId },
      include: { product: { select: { id: true, name: true, sku: true } } },
    });
    await tx.product.update({
      where: { id: input.productId },
      data: {
        stock: { increment: input.quantity },
        ...(!latest || input.occurredAt >= latest.occurredAt ? { costPrice: input.unitCost } : {}),
      },
    });
    return purchase;
  });
}

export async function listExpenses(db: PrismaClient, page: number) {
  const [expenses, total] = await Promise.all([
    db.operatingExpense.findMany({
      orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * 20, take: 20,
      include: { createdBy: { select: { name: true } } },
    }),
    db.operatingExpense.count(),
  ]);
  return { expenses: expenses.map((item) => ({ ...item, occurredOn: dateOnly(item.occurredAt) })), page, total, pageSize: 20 };
}

export async function listPurchases(db: PrismaClient, page: number) {
  const [purchases, total] = await Promise.all([
    db.stockPurchase.findMany({
      orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * 20, take: 20,
      include: { product: { select: { id: true, name: true, sku: true } }, createdBy: { select: { name: true } } },
    }),
    db.stockPurchase.count(),
  ]);
  return { purchases: purchases.map((item) => ({ ...item, occurredOn: dateOnly(item.occurredAt) })), page, total, pageSize: 20 };
}
