import fs from "node:fs";
import path from "node:path";
import { createServer } from "vite";

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const raw = fs.readFileSync(envPath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function main() {
  loadEnvLocal();
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required to run non-PII catalog seeding.");
  }

  const server = await createServer({
    root: process.cwd(),
    server: { middlewareMode: true },
    appType: "custom",
    resolve: {
      alias: {
        "@": path.join(process.cwd(), "src"),
      },
    },
  });

  try {
    const mod = await server.ssrLoadModule("/src/db/seed.ts");
    await mod.seedDatabase();
    console.log("Non-PII catalog seedDatabase() completed cleanly.");
  } finally {
    await server.close();
  }
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
