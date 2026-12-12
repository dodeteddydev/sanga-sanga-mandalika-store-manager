import type { PrismaClient } from "../../generated/prisma/client.ts";
import { PublicError } from "../../shared/public-error.ts";
import { parseCashDate } from "./validation.ts";
import type { CashTransactionInput, RepaymentInput } from "./types.ts";

export async function getCashSummary(db: PrismaClient, page: number) {
  const [transactions, users, total, summary] = await Promise.all([
    db.cashTransaction.findMany({
      orderBy: [{ occurredAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * 20,
      take: 20,
      include: {
        borrower: { select: { id: true, name: true, username: true } },
        createdBy: { select: { id: true, name: true, username: true } },
      },
    }),
    db.user.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, username: true },
    }),
    db.cashTransaction.count(),
    db.$queryRaw<{ withdrawal: { toString(): string }; loan: { toString(): string }; repaid: { toString(): string }; outstanding: { toString(): string } }[]>`
      SELECT
        COALESCE(SUM(CASE WHEN t.type = 'OWNER_WITHDRAWAL' THEN t.amount ELSE 0 END), 0) AS withdrawal,
        COALESCE(SUM(CASE WHEN t.type = 'OWNER_LOAN' THEN t.amount ELSE 0 END), 0) AS loan,
        COALESCE(SUM(CASE WHEN t.type = 'OWNER_LOAN' THEN LEAST(t.amount, COALESCE(r.paid, 0)) ELSE 0 END), 0) AS repaid,
        COALESCE(SUM(CASE WHEN t.type = 'OWNER_LOAN' THEN GREATEST(t.amount - COALESCE(r.paid, 0), 0) ELSE 0 END), 0) AS outstanding
      FROM CashTransaction t
      LEFT JOIN (SELECT transactionId, SUM(amount) AS paid FROM CashRepayment GROUP BY transactionId) r ON r.transactionId = t.id
    `,
  ]);
  const totals = summary[0];
  if (!totals) throw new Error("Ringkasan keuangan tidak tersedia.");
  const repayments = await db.cashRepayment.groupBy({
    by: ["transactionId"],
    where: { transactionId: { in: transactions.map((transaction) => transaction.id) } },
    _sum: { amount: true },
  });
  return {
    users, page, total, pageSize: 20,
    totals: {
      withdrawal: totals.withdrawal.toString(), loan: totals.loan.toString(),
      repaid: totals.repaid.toString(), outstanding: totals.outstanding.toString(),
    },
    transactions: transactions.map((transaction) => ({
      ...transaction,
      paidAmount: repayments.find((repayment) => repayment.transactionId === transaction.id)?._sum.amount?.toString() ?? "0",
    })),
  };
}

export async function createCashTransaction(
  db: PrismaClient,
  userId: string,
  input: CashTransactionInput,
) {
  const { type, amount, description, borrowerId, occurredAt } = input;
  if (borrowerId !== null) {
    const borrower = await db.user.findUnique({ where: { id: borrowerId }, select: { id: true } });
    if (!borrower) throw new PublicError(400, "Peminjam tidak ditemukan.");
  }
  const transactionDate = parseCashDate(occurredAt, "Tanggal pencatatan tidak valid.");
  return db.cashTransaction.create({
    data: {
      type,
      amount,
      description: description.trim(),
      borrowerId: type === "OWNER_LOAN" ? borrowerId : null,
      createdById: userId,
      occurredAt: transactionDate,
    },
    include: {
      borrower: { select: { id: true, name: true, username: true } },
      createdBy: { select: { id: true, name: true, username: true } },
      repayments: true,
    },
  });
}

export async function listRepayments(db: PrismaClient, transactionId: string, page: number) {
  const transaction = await db.cashTransaction.findUnique({ where: { id: transactionId }, select: { id: true } });
  if (!transaction) throw new PublicError(404, "Pencatatan tidak ditemukan.");
  const where = { transactionId: transaction.id };
  const [repayments, total] = await Promise.all([
    db.cashRepayment.findMany({
      where,
      orderBy: [{ paidAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * 20,
      take: 20,
      include: { createdBy: { select: { id: true, name: true, username: true } } },
    }),
    db.cashRepayment.count({ where }),
  ]);
  return { repayments, page, total, pageSize: 20 };
}

export async function createRepayment(
  db: PrismaClient,
  userId: string,
  transactionId: string,
  input: RepaymentInput,
) {
  return db.$transaction(async (tx) => {
    const transaction = await tx.cashTransaction.findUnique({
      where: { id: transactionId },
      include: { repayments: true },
    });
    if (!transaction) throw new PublicError(404, "Pencatatan pinjaman tidak ditemukan.");
    if (transaction.type !== "OWNER_LOAN") {
      throw new PublicError(400, "Pengambilan uang tidak dapat dilunasi.");
    }
    const paid = transaction.repayments.reduce((sum, item) => sum + Number(item.amount), 0);
    const remaining = Number(transaction.amount) - paid;
    if (input.amount > remaining) {
      throw new PublicError(400, `Pelunasan melebihi sisa pinjaman ${remaining.toLocaleString("id-ID")}.`);
    }
    return tx.cashRepayment.create({
      data: {
        transactionId: transaction.id,
        amount: input.amount,
        note: input.note.trim(),
        createdById: userId,
        paidAt: input.paidAt,
      },
      include: { createdBy: { select: { id: true, name: true, username: true } } },
    });
  });
}
