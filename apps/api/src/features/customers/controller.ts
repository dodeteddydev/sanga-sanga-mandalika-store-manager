import type { Request, Response } from "express";
import type { PrismaClient } from "../../generated/prisma/client.ts";
import { respondToPublicError } from "../../shared/public-error.ts";
import { parseDirectoryQuery } from "../../shared/validation.ts";
import type { RequireUser } from "../auth/session.ts";
import { createCustomer, listCustomers } from "./service.ts";
import { parseCustomerInput } from "./validation.ts";

export function createCustomersController(db: PrismaClient, requireUser: RequireUser) {
  return {
    async list(req: Request, res: Response) {
      if (!await requireUser(req, res)) return;
      try {
        const { page, search } = parseDirectoryQuery(req.query);
        res.json(await listCustomers(db, page, search));
      } catch (error) {
        respondToPublicError(error, res);
      }
    },
    async create(req: Request, res: Response) {
      if (!await requireUser(req, res)) return;
      try {
        const customer = await createCustomer(db, parseCustomerInput(req.body));
        res.status(201).json({ customer });
      } catch (error) {
        respondToPublicError(error, res);
      }
    },
  };
}
