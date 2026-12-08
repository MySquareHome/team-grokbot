import { readdir, readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";

const databaseUrl = process.env.DATABASE_URL?.trim() ?? "";

type GlobalDb = typeof globalThis & {
  __teamAssistPgPool?: pg.Pool;
  __teamAssistPglite?: Promise<PGlite>;
};

const g = globalThis as GlobalDb;

export async function sql<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  if (databaseUrl !== "") {
    g.__teamAssistPgPool ??= new pg.Pool({
      connectionString: databaseUrl,
      max: 5,
    });
    return (await g.__teamAssistPgPool.query(text, params)).rows as T[];
  }

  // Next.js can evaluate this module in separate bundles (API vs RSC).
  // Keep one in-memory DB on globalThis so sessions resolve across both.
  g.__teamAssistPglite ??= startLocal().catch((error: unknown) => {
    g.__teamAssistPglite = undefined;
    throw error;
  });
  return (await (await g.__teamAssistPglite).query<T>(text, params)).rows;
}

async function startLocal(): Promise<PGlite> {
  const db = new PGlite();
  const files = (await readdir("migrations").catch(() => []))
    .filter((f) => f.endsWith(".sql"))
    .sort();
  for (const file of files) {
    await db.exec(await readFile(`migrations/${file}`, "utf8"));
  }
  return db;
}
