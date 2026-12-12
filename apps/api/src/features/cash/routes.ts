import type { Express } from "express";
import type { PrismaClient } from "../../generated/prisma/client.ts";
import type { RequireUser } from "../auth/session.ts";
import { createCashController } from "./controller.ts";
import { createBalanceController } from "./balance-controller.ts";

export function registerCashRoutes(app: Express, db: PrismaClient, requireUser: RequireUser) {
  const controller = createCashController(db, requireUser);
  const balance = createBalanceController(db, requireUser);
  app.get("/api/cash/balance", balance.balance);
  app.put("/api/cash/opening", balance.opening);
  app.get("/api/cash/expenses", balance.expenses);
  app.post("/api/cash/expenses", balance.createExpense);
  app.get("/api/cash/purchases", balance.purchases);
  app.post("/api/cash/purchases", balance.createPurchase);
  app.get("/api/cash/summary", controller.summary);
  app.post("/api/cash/transactions", controller.createTransaction);
  app.get("/api/cash/transactions/:id/repayments", controller.repayments);
  app.post("/api/cash/transactions/:id/repayments", controller.createRepayment);
}
