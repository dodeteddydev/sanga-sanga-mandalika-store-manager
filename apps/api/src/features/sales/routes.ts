import type { Express } from "express";
import type { PrismaClient } from "../../generated/prisma/client.ts";
import type { RequireUser } from "../auth/session.ts";
import { createSalesController } from "./controller.ts";

export function registerSalesRoutes(app: Express, db: PrismaClient, requireUser: RequireUser) {
  const controller = createSalesController(db, requireUser);
  app.get("/api/sales/export", controller.export);
  app.get("/api/sales", controller.list);
  app.post("/api/sales", controller.create);
}
