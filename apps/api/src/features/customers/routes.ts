import type { Express } from "express";
import type { PrismaClient } from "../../generated/prisma/client.ts";
import type { RequireUser } from "../auth/session.ts";
import { createCustomersController } from "./controller.ts";

export function registerCustomersRoutes(app: Express, db: PrismaClient, requireUser: RequireUser) {
  const controller = createCustomersController(db, requireUser);
  app.get("/api/customers", controller.list);
  app.post("/api/customers", controller.create);
}
