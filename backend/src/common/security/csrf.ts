import type { RequestHandler } from "express";
import { AppError } from "../errors/app-error";

export const CSRF_HEADER = "x-csrf-protection";
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * CSRF defence for cookie auth, in layers:
 * 1. Cookies are SameSite=Strict, so other sites' requests don't carry them.
 * 2. State-changing requests need a custom header. A cross-origin page can't add one without a
 *    CORS preflight, and CORS only allows our frontend.
 * 3. If the browser sends Origin, it must be one we allow (covers sibling subdomains).
 * No token to store or rotate, which suits a JSON-only API.
 */
export function csrfProtection(allowedOrigins: string[]): RequestHandler {
  return (req, _res, next) => {
    if (SAFE_METHODS.has(req.method)) return next();
    const origin = req.get("origin");
    if (req.get(CSRF_HEADER) !== "1" || (origin && !allowedOrigins.includes(origin))) {
      return next(new AppError(403, "CSRF_REJECTED", "Request blocked by CSRF protection"));
    }
    next();
  };
}
