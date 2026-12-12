import type { Request, Response } from "express";
import type { PrismaClient } from "../../generated/prisma/client.ts";
import { respondToPublicError } from "../../shared/public-error.ts";
import type { RequireUser } from "../auth/session.ts";
import { createExpense, createPurchase, getBalance, listExpenses, listPurchases, setOpening } from "./balance-service.ts";
import { parseExpenseInput, parseOpeningInput, parsePurchaseInput } from "./balance-validation.ts";
import { parseCashPage } from "./validation.ts";

export function createBalanceController(db: PrismaClient, requireUser: RequireUser) {
  return {
    async balance(req: Request, res: Response) {
      if (!await requireUser(req, res)) return;
      res.json(await getBalance(db));
    },
    async opening(req: Request, res: Response) {
      const user = await requireUser(req, res);
      if (!user) return;
      try {
        res.json({ opening: await setOpening(db, user.id, parseOpeningInput(req.body)) });
      } catch (error) {
        respondToPublicError(error, res);
      }
    },
    async expenses(req: Request, res: Response) {
      if (!await requireUser(req, res)) return;
      try {
        res.json(await listExpenses(db, parseCashPage(req.query.page)));
      } catch (error) {
        respondToPublicError(error, res);
      }
    },
    async createExpense(req: Request, res: Response) {
      const user = await requireUser(req, res);
      if (!user) return;
      try {
        res.status(201).json({ expense: await createExpense(db, user.id, parseExpenseInput(req.body)) });
      } catch (error) {
        respondToPublicError(error, res);
      }
    },
    async purchases(req: Request, res: Response) {
      if (!await requireUser(req, res)) return;
      try {
        res.json(await listPurchases(db, parseCashPage(req.query.page)));
      } catch (error) {
        respondToPublicError(error, res);
      }
    },
    async createPurchase(req: Request, res: Response) {
      const user = await requireUser(req, res);
      if (!user) return;
      try {
        res.status(201).json({ purchase: await createPurchase(db, user.id, parsePurchaseInput(req.body)) });
      } catch (error) {
        respondToPublicError(error, res);
      }
    },
  };
}
