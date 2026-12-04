import { AppError } from "../../common/errors/app-error";

export class AiUnavailableError extends AppError {
  /** For our logs only: a status or error name, never request or reply text. */
  constructor(readonly reason = "unavailable") {
    super(503, "AI_UNAVAILABLE", "AI is not available right now. You can fill in your details manually.");
  }
}

export class AiLimitError extends AppError {
  constructor() {
    super(429, "AI_LIMIT_REACHED", "The daily AI limit is reached. You can fill in your details manually.");
  }
}

/** Too many requests in a short time. Temporary: wait and try again. */
export class AiBusyError extends AppError {
  constructor() {
    super(429, "AI_BUSY", "The AI service is busy. Wait a minute and try again.", 60);
  }
}

/**
 * Google answers 429 both for "slow down" and for "daily quota used up". Only an error that names a
 * per-day quota counts as the latter, so a short burst never switches AI off for the day.
 */
export const fromTooManyRequests = (message: string) => (/per[ _-]?day/i.test(message) ? new AiLimitError() : new AiBusyError());
