import type { Express } from "express";
import type { PrismaClient } from "../../generated/prisma/client.ts";
import type { RequireUser } from "../auth/session.ts";
import { createDashboardController } from "./controller.ts";

export function registerDashboardRoutes(app: Express, db: PrismaClient, requireUser: RequireUser) {
  const controller = createDashboardController(db, requireUser);
  app.get("/api/dashboard", controller.summary);
  app.get("/api/dashboard/period", controller.period);
}
