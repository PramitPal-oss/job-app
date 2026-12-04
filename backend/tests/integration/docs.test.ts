import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildOpenApiDocument } from "../../src/common/openapi/document";
import { createHarness, type Harness } from "../helpers";

let h: Harness;
beforeAll(async () => (h = await createHarness()));
afterAll(async () => h?.close());

type Layer = { route?: { path: string; methods: Record<string, boolean> }; handle: { stack?: Layer[] } };

const routes = (stack: Layer[]): string[] =>
  stack.flatMap((layer) => {
    if (layer.route) {
      const path = layer.route.path.replace(/:(\w+)/g, "{$1}");
      return Object.keys(layer.route.methods).map((method) => `${method} ${path}`);
    }
    return layer.handle.stack ? routes(layer.handle.stack) : [];
  });

describe("Swagger", () => {
  it("documents every API route, and nothing that doesn't exist", () => {
    const actual = routes((h.app.router as unknown as { stack: Layer[] }).stack).filter((r) => !r.includes("/api/openapi.json"));
    const documented = Object.entries(buildOpenApiDocument().paths).flatMap(([path, ops]) => Object.keys(ops).map((m) => `${m} ${path}`));
    expect(actual.sort()).toEqual(documented.sort());
    expect(actual.length).toBeGreaterThan(20);
  });

  it("serves the UI and the document outside production", async () => {
    expect((await request(h.app).get("/api/openapi.json")).body.paths["/auth/verify-otp"].post).toBeDefined();
    expect((await request(h.app).get("/api/docs/")).text).toContain("swagger-ui");
  });
});
