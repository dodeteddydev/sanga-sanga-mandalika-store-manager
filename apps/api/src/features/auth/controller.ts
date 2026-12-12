import type { Request, Response } from "express";
import type { PrismaClient } from "../../generated/prisma/client.ts";
import { respondToPublicError } from "../../shared/public-error.ts";
import { getSessionUser, login, logout } from "./service.ts";
import { cookieName } from "./session.ts";
import { parseLoginInput } from "./validation.ts";

export function createAuthController(db: PrismaClient, secureCookies: boolean) {
  return {
    async login(req: Request, res: Response) {
      try {
        const { username, password } = parseLoginInput(req.body);
        const result = await login(db, username, password);
        res.cookie(cookieName, result.token, {
          httpOnly: true, secure: secureCookies, sameSite: "strict", path: "/", expires: result.expiresAt,
        });
        res.json({ user: result.user });
      } catch (error) {
        respondToPublicError(error, res);
      }
    },
    async me(req: Request, res: Response) {
      try {
        res.json({ user: await getSessionUser(db, req.cookies?.[cookieName]) });
      } catch (error) {
        respondToPublicError(error, res);
      }
    },
    async logout(req: Request, res: Response) {
      await logout(db, req.cookies?.[cookieName]);
      res.clearCookie(cookieName, { httpOnly: true, secure: secureCookies, sameSite: "strict", path: "/" });
      res.status(204).end();
    },
  };
}
