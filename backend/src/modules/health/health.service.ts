export type Check = () => Promise<unknown>;
export type Checks = Record<string, Check>;

function withTimeout(promise: Promise<unknown>, ms: number) {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error("timeout")), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

export async function runChecks(checks: Checks, timeoutMs = 2000) {
  const entries = await Promise.all(
    Object.entries(checks).map(async ([name, check]) => {
      try {
        await withTimeout(check(), timeoutMs);
        return [name, "up"] as const;
      } catch {
        return [name, "down"] as const;
      }
    }),
  );
  const healthy = entries.every(([, state]) => state === "up");
  return { healthy, checks: Object.fromEntries(entries) };
}
