import nodemailer from "nodemailer";
import type { Env } from "../config/env";

export interface Mailer {
  sendOtp(to: string, code: string): Promise<void>;
}

export function createMailer(env: Env): Mailer {
  const transport = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    // Refuse to send codes in clear text in production.
    requireTLS: env.NODE_ENV === "production" && !env.SMTP_SECURE,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
    connectionTimeout: 10_000,
    socketTimeout: 10_000,
  });
  return {
    async sendOtp(to, code) {
      await transport.sendMail({
        from: env.MAIL_FROM,
        to,
        subject: "Your Job Tracker sign-in code",
        text: `Your sign-in code is ${code}. It expires in 5 minutes.\n\nIf you didn't ask for it, you can ignore this email.`,
      });
    },
  };
}
