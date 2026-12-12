import type { Request, Response } from "express";
import type { PrismaClient } from "../../generated/prisma/client.ts";
import { respondToPublicError } from "../../shared/public-error.ts";
import { parseDirectoryQuery } from "../../shared/validation.ts";
import type { RequireUser } from "../auth/session.ts";
import { createProduct, listProducts, listPublicProducts, updateProduct } from "./service.ts";
import { parseProductInput, parseProductUpdate } from "./validation.ts";

export function createProductsController(db: PrismaClient, requireUser: RequireUser) {
  return {
    async list(req: Request, res: Response) {
      if (!await requireUser(req, res)) return;
      try {
        const { page, search } = parseDirectoryQuery(req.query);
        res.json(await listProducts(db, page, search));
      } catch (error) {
        respondToPublicError(error, res);
      }
    },
    async create(req: Request, res: Response) {
      if (!await requireUser(req, res)) return;
      try {
        const product = await createProduct(db, parseProductInput(req.body));
        res.status(201).json({ product });
      } catch (error) {
        respondToPublicError(error, res);
      }
    },
    async update(req: Request<{ id: string }>, res: Response) {
      if (!await requireUser(req, res)) return;
      try {
        const product = await updateProduct(db, req.params.id, parseProductUpdate(req.body));
        res.json({ product });
      } catch (error) {
        respondToPublicError(error, res);
      }
    },
    async listPublic(_req: Request, res: Response) {
      res.json({ products: await listPublicProducts(db) });
    },
  };
}
