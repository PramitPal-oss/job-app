import type { Request, Response } from "express";
import { AppError } from "../../common/errors/app-error";
import type { UsersService } from "../users/users.service";
import { clearAuthCookies, REFRESH_COOKIE, setAuthCookies } from "./auth.cookies";
import { requestOtpSchema, verifyOtpSchema } from "./auth.schema";
import { OTP_TTL_SECONDS, RESEND_WAIT_SECONDS, type OtpService } from "./otp.service";
import type { ClientInfo, TokenService } from "./token.service";

const client = (req: Request): ClientInfo => ({ ip: req.ip ?? null, userAgent: req.get("user-agent") ?? null });
const refreshCookie = (req: Request): string | undefined => req.cookies?.[REFRESH_COOKIE];

export function authController(otp: OtpService, tokens: TokenService, users: UsersService) {
  return {
    async requestOtp(req: Request, res: Response) {
      const { email } = requestOtpSchema.parse(req.body);
      await otp.request(email, req.ip ?? "unknown");
      res.json({ expiresIn: OTP_TTL_SECONDS, resendIn: RESEND_WAIT_SECONDS });
    },

    async verifyOtp(req: Request, res: Response) {
      const { email, code } = verifyOtpSchema.parse(req.body);
      await otp.verify(email, code, req.ip ?? "unknown");
      const user = await users.findOrCreate(email);
      setAuthCookies(res, await tokens.issue(user.id, client(req)));
      res.json({ user: await users.me(user.id) });
    },

    async refresh(req: Request, res: Response) {
      const token = refreshCookie(req);
      if (!token) throw new AppError(401, "UNAUTHENTICATED", "Sign in again");
      try {
        setAuthCookies(res, await tokens.rotate(token, client(req)));
      } catch (err) {
        if (err instanceof AppError) clearAuthCookies(res);
        throw err;
      }
      res.status(204).end();
    },

    async logout(req: Request, res: Response) {
      const token = refreshCookie(req);
      if (token) await tokens.revoke(token);
      clearAuthCookies(res);
      res.status(204).end();
    },
  };
}
