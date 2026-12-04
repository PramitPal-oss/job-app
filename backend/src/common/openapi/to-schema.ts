import { z } from "zod";

/** Turns a Zod schema into an OpenAPI 3.1 schema, so docs and code share one definition. */
export function toSchema(schema: z.ZodType) {
  const { $schema: _, ...json } = z.toJSONSchema(schema, { io: "input", unrepresentable: "any" });
  return json;
}
