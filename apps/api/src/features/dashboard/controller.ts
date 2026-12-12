import type { Request, Response } from "express";
import type { PrismaClient } from "../../generated/prisma/client.ts";
import { respondToPublicError } from "../../shared/public-error.ts";
import type { RequireUser } from "../auth/session.ts";
import { getDashboard, getPeriodDashboard } from "./service.ts";
import { parsePeriodQuery } from "./validation.ts";

export function createDashboardController(db: PrismaClient, requireUser: RequireUser) {
  return {
    async summary(req: Request, res: Response) {
      if (!await requireUser(req, res)) return;
      res.json(await getDashboard(db));
    },
    async period(req: Request, res: Response) {
      if (!await requireUser(req, res)) return;
      try {
        const { from, to } = parsePeriodQuery(req.query);
        res.json(await getPeriodDashboard(db, from, to));
      } catch (error) {
        respondToPublicError(error, res);
      }
    },
  };
}
