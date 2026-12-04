import { AppError } from "../../common/errors/app-error";

export class AiUnavailableError extends AppError {
  constructor() {
    super(503, "AI_UNAVAILABLE", "AI is not available right now. You can fill in your details manually.");
  }
}

export class AiLimitError extends AppError {
  constructor() {
    super(429, "AI_LIMIT_REACHED", "The daily AI limit is reached. You can fill in your details manually.");
  }
}
