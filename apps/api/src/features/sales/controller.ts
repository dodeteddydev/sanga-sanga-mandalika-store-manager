import type { Request, Response } from "express";
import type { PrismaClient } from "../../generated/prisma/client.ts";
import { respondToPublicError } from "../../shared/public-error.ts";
import type { RequireUser } from "../auth/session.ts";
import { createSale, listSales, listSalesForExport } from "./service.ts";
import { createSalesWorkbook } from "./export.ts";
import { parseSaleInput, parseSalesExportQuery, parseSalesQuery } from "./validation.ts";

export function createSalesController(db: PrismaClient, requireUser: RequireUser) {
  return {
    async export(req: Request, res: Response) {
      if (!await requireUser(req, res)) return;
      try {
        const query = parseSalesExportQuery(req.query);
        const workbook = await createSalesWorkbook(await listSalesForExport(db, query));
        res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        res.setHeader("Content-Disposition", `attachment; filename="penjualan-${query.start}-${query.end}.xlsx"`);
        res.setHeader("Cache-Control", "no-store");
        res.send(workbook);
      } catch (error) {
        respondToPublicError(error, res);
      }
    },
    async list(req: Request, res: Response) {
      if (!await requireUser(req, res)) return;
      try {
        res.json(await listSales(db, parseSalesQuery(req.query)));
      } catch (error) {
        respondToPublicError(error, res);
      }
    },
    async create(req: Request, res: Response) {
      const user = await requireUser(req, res);
      if (!user) return;
      try {
        const sale = await createSale(db, user.id, parseSaleInput(req.body));
        res.status(201).json({ sale });
      } catch (error) {
        respondToPublicError(error, res);
      }
    },
  };
}
