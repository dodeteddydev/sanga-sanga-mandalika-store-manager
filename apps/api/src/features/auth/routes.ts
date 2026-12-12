import { rateLimit } from "express-rate-limit";
import type { Express } from "express";
import type { PrismaClient } from "../../generated/prisma/client.ts";
import { createAuthController } from "./controller.ts";

export function registerAuthRoutes(app: Express, db: PrismaClient, secureCookies: boolean) {
  const controller = createAuthController(db, secureCookies);
  app.post("/api/auth/login", rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { message: "Terlalu banyak percobaan. Coba lagi nanti." },
  }), controller.login);
  app.get("/api/auth/me", controller.me);
  app.post("/api/auth/logout", controller.logout);
}
