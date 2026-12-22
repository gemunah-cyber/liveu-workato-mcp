/**
 * Cursor MCP entry: load workspace .env then start Workato MCP (stdio).
 * Set LIVEU_MCP_DOTENV to override. If no file exists, inherit process env
 * (Cursor Cloud secrets).
 */
import { existsSync } from "node:fs";
import { spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";

const __dirname = dirname(fileURLToPath(import.meta.url));
const packageRoot = join(__dirname, "..");

function resolveDotenvPath() {
  const override = (process.env.LIVEU_MCP_DOTENV || "").trim();
  if (override) return override;
  const candidates = [
    join(packageRoot, "..", "..", ".env"),
    join(packageRoot, ".env"),
  ];
  return candidates.find((p) => existsSync(p));
}

const dotenvPath = resolveDotenvPath();
if (dotenvPath) {
  const loaded = config({ path: dotenvPath, override: false });
  if (loaded.error) {
    console.error(
      `workato-mcp: could not load ${dotenvPath} (${loaded.error.message})`
    );
  }
}

const entry = join(packageRoot, "dist", "index.js");
if (!existsSync(entry)) {
  console.error(
    `workato-mcp: missing ${entry}. Run npm ci && npm run build in tools/workato-mcp.`
  );
  process.exit(1);
}

const child = spawn(
  process.execPath,
  ["--use-system-ca", entry, ...process.argv.slice(2)],
  {
    stdio: "inherit",
    env: process.env,
    windowsHide: true,
  }
);

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 1);
});
