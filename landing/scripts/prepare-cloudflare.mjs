import { spawnSync } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, "..", "..");
const BUILD_SCRIPT = path.join(REPO_ROOT, "landing", "build.mjs");
const OUT = path.resolve(process.env.CLOUDFLARE_OUT || path.join(REPO_ROOT, ".cloudflare", "output", "v1"));
const INCLUDE_DOMAINS = (process.env.CLOUDFLARE_INCLUDE_DOMAINS ?? "1") !== "0";

const within = (parent, child) => {
  const relative = path.relative(parent, child);
  return relative === "" || (relative !== ".." && !relative.startsWith(".." + path.sep) && !path.isAbsolute(relative));
};

// Resolve existing ancestors too, so an output path through a symlink cannot erase sources.
function canonical(destination) {
  if (existsSync(destination)) return realpathSync(destination);
  const parent = path.dirname(destination);
  if (parent === destination) return destination;
  return path.join(canonical(parent), path.basename(destination));
}

let existingInfo = null;
try {
  existingInfo = lstatSync(OUT);
} catch (error) {
  if (error?.code !== "ENOENT") throw error;
}

const isExistingNonDirectory =
  existingInfo !== null &&
  (existingInfo.isSymbolicLink() ? !existsSync(OUT) || !statSync(OUT).isDirectory() : !existingInfo.isDirectory());

const output = canonical(OUT);
const repoRoot = realpathSync(REPO_ROOT);
const tmpRoot = realpathSync(tmpdir());
const protectedDirs = [".git", "src", "test", "scripts", "landing", "docs", "node_modules"];

if (
  isExistingNonDirectory ||
  within(output, repoRoot) ||
  within(output, tmpRoot) ||
  protectedDirs.some((dir) => within(path.join(repoRoot, dir), output))
) {
  throw new Error(`Unsafe CLOUDFLARE_OUT: ${OUT}`);
}

const config = {
  producer: {
    name: "losql",
    version: "1.0.0",
  },
  buildContext: {
    isPreview: false,
  },
};

const workerConfig = {
  name: "losql",
  compatibilityDate: "2026-12-09",
  assets: {
    htmlHandling: "auto-trailing-slash",
    notFoundHandling: "404-page",
  },
  ...(INCLUDE_DOMAINS ? { domains: ["losql.dev"] } : {}),
  workersDev: true,
};

const workerDir = path.join(OUT, "workers", "default");
const assetsDir = path.join(workerDir, "assets");

rmSync(OUT, { recursive: true, force: true });
mkdirSync(workerDir, { recursive: true });
writeFileSync(path.join(OUT, "config.json"), JSON.stringify(config, null, 2) + "\n");
writeFileSync(path.join(workerDir, "worker.config.json"), JSON.stringify(workerConfig, null, 2) + "\n");

const build = spawnSync(process.execPath, [BUILD_SCRIPT], {
  cwd: REPO_ROOT,
  env: { ...process.env, LANDING_OUT: assetsDir },
  stdio: "inherit",
});

if (build.error) throw build.error;
if (build.status !== 0) {
  process.exit(build.status ?? 1);
}

console.log(`Prepared Cloudflare Build Output v1 → ${OUT}`);
