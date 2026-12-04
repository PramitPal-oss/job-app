import { z } from "zod";
import { createDataSource } from "./data-source";

async function main() {
  const db = createDataSource(z.url().parse(process.env.DATABASE_URL));
  await db.initialize();
  try {
    if (process.argv[2] === "revert") {
      await db.undoLastMigration();
      console.log("Reverted the last migration");
    } else {
      const done = await db.runMigrations();
      console.log(done.length ? `Applied: ${done.map((m) => m.name).join(", ")}` : "Nothing to apply");
    }
  } finally {
    await db.destroy();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
