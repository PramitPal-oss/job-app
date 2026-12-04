import { z } from "zod";

const email = z.string().trim().toLowerCase().max(254).pipe(z.email());

export const requestOtpSchema = z.object({ email });
export const verifyOtpSchema = z.object({ email, code: z.string().regex(/^\d{6}$/, "must be 6 digits") });
