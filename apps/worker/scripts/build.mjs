import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const workerRoot = join(here, "..");
const coreDist = join(workerRoot, "../../packages/core/dist/index.js");
const vendorEntry = join(workerRoot, "vendor/core/dist/index.js");
const require = createRequire(join(workerRoot, "package.json"));

function run(command, args) {
  const result = spawnSync(command, args, { cwd: workerRoot, stdio: "inherit", shell: false });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

if (existsSync(coreDist)) {
  run(process.execPath, [join(here, "vendor-core.mjs")]);
}

if (!existsSync(vendorEntry)) {
  console.error("Missing vendor/core. The standalone app needs the vendored license engine.");
  process.exit(1);
}

let tscBin;
try {
  tscBin = require.resolve("typescript/bin/tsc");
} catch {
  console.error("Missing typescript. Run npm install before build.");
  process.exit(1);
}

run(process.execPath, [tscBin, "-p", "tsconfig.json"]);
