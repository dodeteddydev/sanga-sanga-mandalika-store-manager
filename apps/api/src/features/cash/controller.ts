import type { Request, Response } from "express";
import type { PrismaClient } from "../../generated/prisma/client.ts";
import { respondToPublicError } from "../../shared/public-error.ts";
import type { RequireUser } from "../auth/session.ts";
import { createCashTransaction, createRepayment, getCashSummary, listRepayments } from "./service.ts";
import { parseCashPage, parseCashTransactionInput, parseRepaymentInput } from "./validation.ts";

export function createCashController(db: PrismaClient, requireUser: RequireUser) {
  return {
    async summary(req: Request, res: Response) {
      if (!await requireUser(req, res)) return;
      try {
        res.json(await getCashSummary(db, parseCashPage(req.query.page)));
      } catch (error) {
        respondToPublicError(error, res);
      }
    },
    async createTransaction(req: Request, res: Response) {
      const user = await requireUser(req, res);
      if (!user) return;
      try {
        const transaction = await createCashTransaction(db, user.id, parseCashTransactionInput(req.body));
        res.status(201).json({ transaction });
      } catch (error) {
        respondToPublicError(error, res);
      }
    },
    async repayments(req: Request<{ id: string }>, res: Response) {
      if (!await requireUser(req, res)) return;
      try {
        res.json(await listRepayments(db, req.params.id, parseCashPage(req.query.page)));
      } catch (error) {
        respondToPublicError(error, res);
      }
    },
    async createRepayment(req: Request<{ id: string }>, res: Response) {
      const user = await requireUser(req, res);
      if (!user) return;
      try {
        const repayment = await createRepayment(db, user.id, req.params.id, parseRepaymentInput(req.body));
        res.status(201).json({ repayment });
      } catch (error) {
        respondToPublicError(error, res);
      }
    },
  };
}
