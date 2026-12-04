import { describe, expect, it } from "vitest";
import { createLogger } from "../../src/common/logger/logger";

describe("logger", () => {
  it("redacts cookies, emails and tokens", () => {
    let output = "";
    const logger = createLogger("info", { write: (line: string) => void (output += line) });
    logger.info({
      req: { headers: { cookie: "SECRET1", authorization: "SECRET2" } },
      res: { headers: { "set-cookie": "SECRET3" } },
      email: "SECRET4",
      body: { refreshToken: "SECRET5", code: "SECRET6" },
    });
    const err = Object.assign(new Error("query failed"), { parameters: ["SECRET7"], detail: "SECRET8", driverError: { detail: "SECRET9" } });
    logger.error({ err });
    expect(output).toContain("query failed");
    expect(output).not.toMatch(/SECRET/);
  });
});
