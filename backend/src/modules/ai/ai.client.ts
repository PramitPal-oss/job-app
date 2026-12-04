import { ApiError, GoogleGenAI } from "@google/genai";
import type { Env } from "../../common/config/env";
import { EMBEDDING_DIMENSIONS } from "../../common/db/constants";
import { AiUnavailableError, fromTooManyRequests } from "./ai.errors";

export type JsonRequest = { system: string; prompt: string; schema: unknown };

/** The only part that talks to Google. Tests replace it with a fake. */
export interface AiClient {
  generateJson(request: JsonRequest): Promise<unknown>;
  embed(text: string): Promise<number[]>;
}

export function createGeminiClient(env: Env): AiClient {
  const genai = env.GEMINI_API_KEY ? new GoogleGenAI({ apiKey: env.GEMINI_API_KEY }) : null;

  async function call<T>(fn: (client: GoogleGenAI) => Promise<T>): Promise<T> {
    if (!genai) throw new AiUnavailableError("no API key");
    try {
      return await fn(genai);
    } catch (err) {
      if (err instanceof ApiError && err.status === 429) throw fromTooManyRequests(err.message);
      // The SDK error can echo the request, so only its status or name is kept.
      throw new AiUnavailableError(err instanceof ApiError ? `Google HTTP ${err.status}` : (err as Error).name);
    }
  }

  return {
    async generateJson({ system, prompt, schema }) {
      const text = await call(async (client) => {
        const response = await client.models.generateContent({
          model: env.GEMINI_MODEL,
          contents: prompt,
          config: {
            systemInstruction: system,
            responseMimeType: "application/json",
            responseJsonSchema: schema,
            abortSignal: AbortSignal.timeout(90_000),
          },
        });
        return response.text;
      });
      try {
        return JSON.parse(text ?? "");
      } catch {
        throw new AiUnavailableError(text ? "reply was not valid JSON" : "empty reply");
      }
    },

    async embed(text) {
      const values = await call(async (client) => {
        const response = await client.models.embedContent({
          model: env.GEMINI_EMBEDDING_MODEL,
          contents: text,
          config: { outputDimensionality: EMBEDDING_DIMENSIONS, abortSignal: AbortSignal.timeout(30_000) },
        });
        return response.embeddings?.[0]?.values;
      });
      if (values?.length !== EMBEDDING_DIMENSIONS) throw new AiUnavailableError();
      return values;
    },
  };
}
