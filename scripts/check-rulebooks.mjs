import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const EVENTS_TS = path.join(ROOT, "src", "data", "events.ts");
const PUBLIC_DIR = path.join(ROOT, "public");

function extractRulebookUrls() {
  const source = fs.readFileSync(EVENTS_TS, "utf8");
  const matches = [...source.matchAll(/url:\s*"(\/rulebooks\/[^"]+\.pdf)"/g)];
  return Array.from(new Set(matches.map((m) => m[1])));
}

async function main() {
  const urls = extractRulebookUrls();
  if (urls.length === 0) {
    throw new Error("No rulebook URLs found in src/data/events.ts");
  }

  const missing = [];
  for (const url of urls) {
    const absPath = path.join(PUBLIC_DIR, url.replace(/^\//, ""));
    if (!fs.existsSync(absPath)) {
      missing.push(url);
      continue;
    }
    const stat = fs.statSync(absPath);
    if (stat.size < 1024) {
      missing.push(`${url} (file too small: ${stat.size} bytes)`);
    }
  }

  if (missing.length > 0) {
    console.error("Rulebook verification failed:", missing);
    process.exit(1);
  }

  // Verify shared dance-events.pdf is no longer the primary link for DYNAMIX/TARANG/GROOVEX
  for (const slugFile of ["/rulebooks/dynamix.pdf", "/rulebooks/tarang.pdf", "/rulebooks/groovex.pdf"]) {
    if (!urls.includes(slugFile)) {
      console.error(`Expected per-event dance rulebook link missing in events.ts: ${slugFile}`);
      process.exit(1);
    }
  }

  // Optional HTTP 200 verification against running server if CHECK_BASE_URL is supplied
  const baseUrl = process.env.CHECK_BASE_URL?.trim();
  if (baseUrl) {
    for (const url of urls) {
      const target = `${baseUrl.replace(/\/$/, "")}${url}`;
      const res = await fetch(target, { method: "HEAD" });
      if (res.status !== 200) {
        console.error(`HTTP ${res.status} for ${target}`);
        process.exit(1);
      }
    }
    console.log(`HTTP 200 check passed for all ${urls.length} rulebooks against ${baseUrl}.`);
  }

  console.log(`Rulebook check passed: all ${urls.length} unique rulebooks present & non-empty.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
