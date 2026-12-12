import { createHash } from "node:crypto";
import type { Request, Response } from "express";
import type { PrismaClient } from "../../generated/prisma/client.ts";

export const cookieName = "sanga_session";

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function createRequireUser(db: PrismaClient) {
  async function currentUser(req: Request) {
    const token: unknown = req.cookies?.[cookieName];
    if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) return null;
    const session = await db.session.findUnique({
      where: { id: hashToken(token) },
      include: { user: true },
    });
    if (!session || session.expiresAt <= new Date()) return null;
    return session.user;
  }

  async function requireUser(req: Request, res: Response) {
    const user = await currentUser(req);
    if (!user) {
      res.status(401).json({ message: "Silakan masuk terlebih dahulu." });
      return null;
    }
    return user;
  }

  return requireUser;
}

export type RequireUser = ReturnType<typeof createRequireUser>;
