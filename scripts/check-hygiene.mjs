import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const SCAN_DIRS = ["src", "public", "tests", "docs"];
const FORBIDDEN_PATTERN = /\b(thiya|ignis|fenix)\b/i;
const CONTACT_LITERALS = [
  "tracescultural@gmail.com",
  "9003214100",
  "90032 14100",
];

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "screens") continue;
      files.push(...walk(full));
    } else if (/\.(ts|tsx|js|jsx|mjs|cjs|css|md|svg|json)$/i.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

const errors = [];

for (const dir of SCAN_DIRS) {
  for (const file of walk(path.join(ROOT, dir))) {
    const rel = path.relative(ROOT, file).replace(/\\/g, "/");
    const content = fs.readFileSync(file, "utf8");

    if (FORBIDDEN_PATTERN.test(rel) || FORBIDDEN_PATTERN.test(content)) {
      errors.push(`Forbidden brand reference found in ${rel}`);
    }

    if (dir === "src" && rel !== "src/config/site.ts") {
      for (const literal of CONTACT_LITERALS) {
        if (content.includes(literal)) {
          errors.push(`Contact literal "${literal}" found outside src/config/site.ts in ${rel}`);
        }
      }
    }
  }
}

if (errors.length > 0) {
  console.error("Hygiene checks failed:\n" + errors.map((e) => ` - ${e}`).join("\n"));
  process.exit(1);
}

console.log("Brand & contact hygiene checks passed.");
