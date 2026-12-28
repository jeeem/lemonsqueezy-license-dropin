import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const workerRoot = join(here, "..");
const coreRoot = join(workerRoot, "../../packages/core");
const vendorRoot = join(workerRoot, "vendor/core");

mkdirSync(vendorRoot, { recursive: true });
rmSync(join(vendorRoot, "dist"), { recursive: true, force: true });
cpSync(join(coreRoot, "dist"), join(vendorRoot, "dist"), {
  recursive: true,
  filter: (source) => !source.endsWith(".map"),
});

for (const file of readdirSync(join(vendorRoot, "dist"))) {
  if (!file.endsWith(".js") && !file.endsWith(".d.ts")) continue;
  const path = join(vendorRoot, "dist", file);
  const stripped = readFileSync(path, "utf8").replace(/\n\/\/# sourceMappingURL=.*$/u, "\n");
  writeFileSync(path, stripped);
}

const corePackage = JSON.parse(readFileSync(join(coreRoot, "package.json"), "utf8"));
writeFileSync(
  join(vendorRoot, "package.json"),
  `${JSON.stringify(
    {
      name: corePackage.name,
      version: corePackage.version,
      type: "module",
      main: "./dist/index.js",
      types: "./dist/index.d.ts",
      exports: {
        ".": {
          types: "./dist/index.d.ts",
          import: "./dist/index.js",
          default: "./dist/index.js",
        },
      },
    },
    null,
    2,
  )}\n`,
);
