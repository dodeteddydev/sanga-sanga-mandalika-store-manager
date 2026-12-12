import type { Express } from "express";
import type { PrismaClient } from "../../generated/prisma/client.ts";
import type { RequireUser } from "../auth/session.ts";
import { createProductsController } from "./controller.ts";

export function registerProductsRoutes(app: Express, db: PrismaClient, requireUser: RequireUser) {
  const controller = createProductsController(db, requireUser);
  app.get("/api/products", controller.list);
  app.post("/api/products", controller.create);
  app.patch("/api/products/:id", controller.update);
  app.get("/api/public/products", controller.listPublic);
}
