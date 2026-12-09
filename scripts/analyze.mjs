import { execSync } from "node:child_process";

process.env.ANALYZE = "true";
execSync("npx next build --webpack", { stdio: "inherit" });
