import { toSchema } from "../../common/openapi/to-schema";
import { healthResponseSchema } from "./health.schema";

const body = () => ({ "application/json": { schema: toSchema(healthResponseSchema) } });

export const healthPaths = {
  "/health": {
    get: {
      tags: ["Health"],
      summary: "Check Postgres and Redis",
      responses: {
        200: { description: "All dependencies are up", content: body() },
        503: { description: "At least one dependency is down", content: body() },
      },
    },
  },
};
