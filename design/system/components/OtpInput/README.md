# OtpInput

Six single-digit boxes for the email login code, with the expiry timer and resend countdown underneath.

- **shadcn/ui:** `InputOTP` (input-otp) with `InputOTPGroup` and six `InputOTPSlot`s, `maxLength={6}`, `pattern={REGEXP_ONLY_DIGITS}`; slots `h-14 w-12 text-[22px] font-mono`.
- Provide: `value`, `status` (`typing` | `error` | `expired` | `locked`), seconds left until expiry (starts at 5:00) and until resend (starts at 0:60).
- Behaviour: typing a digit moves focus to the next box; Backspace on an empty box moves back; pasting 6 digits fills all boxes and submits. Use `inputmode="numeric"` and `autocomplete="one-time-code"` on the first box.
- Submit automatically when the 6th digit is entered; there is also a "Verify" button for clarity.
- Wrong code: red 2px borders **plus** an error line with the `alert` icon and attempts left. Clear the boxes and focus the first.
- Expired: keep the digits, say it expired, offer "Send a new code" (primary).
- Locked (too many attempts): disable the boxes, show a danger alert with the wait time, keep "Change email" available.
- Resend is a disabled button reading "Resend code in 0:42" until the 60 s pass, then "Resend code".
