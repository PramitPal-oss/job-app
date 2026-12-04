# Screen: OTP check

Screen 2, shown in its four states: default, wrong code, expired code and too many attempts.

- 6 boxes (OtpInput), 5-minute expiry countdown, "Resend code" disabled for 60 seconds, "Change email" link back to screen 1.
- Wrong code clears the boxes and shows attempts left (5 attempts per code).
- Expired: keep the digits, primary becomes "Send a new code".
- Too many attempts: boxes disabled, danger alert with the wait time; only "Change email" remains.
