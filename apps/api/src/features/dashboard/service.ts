import type { PrismaClient } from "../../generated/prisma/client.ts";

export async function getDashboard(db: PrismaClient) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const [customerCount, productCount, salesToday, receivables, lowStock] = await Promise.all([
    db.customer.count(),
    db.product.count(),
    db.sale.aggregate({ where: { soldAt: { gte: today, lt: tomorrow } }, _count: true, _sum: { total: true } }),
    db.sale.aggregate({ where: { status: { not: "PAID" } }, _sum: { total: true, paidAmount: true } }),
    db.product.count({ where: { stock: { lte: 5 } } }),
  ]);
  return {
    customerCount,
    productCount,
    lowStock,
    salesTodayCount: salesToday._count,
    salesTodayTotal: Number(salesToday._sum.total ?? 0),
    receivableTotal: Number(receivables._sum.total ?? 0) - Number(receivables._sum.paidAmount ?? 0),
  };
}

export async function getPeriodDashboard(db: PrismaClient, from: Date, to: Date) {
  const rows = await db.$queryRaw<{
    saleCount: bigint;
    knownCount: bigint;
    revenue: { toString(): string } | null;
    knownRevenue: { toString(): string } | null;
    grossProfit: { toString(): string } | null;
  }[]>`
    SELECT COUNT(*) AS saleCount,
      COUNT(cost) AS knownCount,
      SUM(total) AS revenue,
      SUM(CASE WHEN cost IS NOT NULL THEN total END) AS knownRevenue,
      SUM(CASE WHEN cost IS NOT NULL THEN total - cost END) AS grossProfit
    FROM (
      SELECT s.total,
        (SELECT CASE WHEN COUNT(*) > 0 AND COUNT(i.unitCost) = COUNT(*)
          THEN SUM(i.unitCost * i.quantity) ELSE NULL END
         FROM SaleItem i WHERE i.saleId = s.id) AS cost
      FROM Sale s
      WHERE s.soldAt >= ${from} AND s.soldAt < ${to}
    ) AS periodSales
  `;
  const row = rows[0];
  if (!row) throw new Error("Ringkasan periode tidak tersedia.");
  return {
    saleCount: Number(row.saleCount),
    knownCount: Number(row.knownCount),
    revenue: row.revenue?.toString() ?? "0",
    knownRevenue: row.knownRevenue?.toString() ?? "0",
    grossProfit: row.grossProfit?.toString() ?? null,
  };
}
