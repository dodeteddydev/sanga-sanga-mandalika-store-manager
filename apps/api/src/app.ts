import cookieParser from "cookie-parser";
import express from "express";
import type { ErrorRequestHandler } from "express";
import helmet from "helmet";
import type { PrismaClient } from "./generated/prisma/client.ts";
import { registerAuthRoutes } from "./features/auth/routes.ts";
import { createRequireUser } from "./features/auth/session.ts";
import { registerCustomersRoutes } from "./features/customers/routes.ts";
import { registerProductsRoutes } from "./features/products/routes.ts";
import { registerSalesRoutes } from "./features/sales/routes.ts";
import { registerCashRoutes } from "./features/cash/routes.ts";
import { registerDashboardRoutes } from "./features/dashboard/routes.ts";

export function createApp(db: PrismaClient, origin: string, secureCookies: boolean) {
  const app = express();
  app.disable("x-powered-by");
  app.use(helmet());
  app.use(express.json({ limit: "10kb" }));
  app.use(cookieParser());

  const requireUser = createRequireUser(db);

  app.use("/api", (req, res, next) => {
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && req.get("origin") !== origin) {
      res.status(403).json({ message: "Permintaan ditolak." });
      return;
    }
    next();
  });

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  registerAuthRoutes(app, db, secureCookies);
  registerCustomersRoutes(app, db, requireUser);
  registerProductsRoutes(app, db, requireUser);
  registerSalesRoutes(app, db, requireUser);
  registerCashRoutes(app, db, requireUser);
  registerDashboardRoutes(app, db, requireUser);

  const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
    console.error("Permintaan gagal:", error);
    res.status(500).json({ message: "Terjadi kesalahan. Silakan coba lagi." });
  };
  app.use(errorHandler);
  return app;
}
