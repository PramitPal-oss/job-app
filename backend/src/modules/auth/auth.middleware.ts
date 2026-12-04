import type { Request, RequestHandler } from "express";
import { AppError } from "../../common/errors/app-error";
import { ACCESS_COOKIE } from "./auth.cookies";
import type { TokenService } from "./token.service";

declare global {
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

export function requireAuth(tokens: TokenService): RequestHandler {
  return (req, _res, next) => {
    const token: unknown = req.cookies?.[ACCESS_COOKIE];
    if (typeof token !== "string") return next(new AppError(401, "UNAUTHENTICATED", "Sign in first"));
    req.userId = tokens.verifyAccess(token);
    next();
  };
}

/** For handlers behind requireAuth. */
export function userId(req: Request): string {
  if (!req.userId) throw new AppError(401, "UNAUTHENTICATED", "Sign in first");
  return req.userId;
}
