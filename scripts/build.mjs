/**
 * `npm run build`: bundles the extension into dist/, ready for "Load unpacked".
 * `npm run zip` (`--zip`) also writes no-yt-shorts-<version>.zip for the store.
 *
 * The version in dist/manifest.json is EXT_VERSION when that is set (the publish
 * workflow sets it, because every upload to the store needs a higher version),
 * else the version in package.json.
 */
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { build } from "esbuild";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const version = process.env.EXT_VERSION || pkg.version;
if (!/^\d+(\.\d+){0,3}$/.test(version)) {
  console.error(`build: "${version}" is not a version the store takes (1 to 4 numbers with dots)`);
  process.exit(1);
}

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

const common = {
  bundle: true,
  target: "chrome120",
  logLevel: "info",
  legalComments: "none",
  // Readable output: the store reviews the code, and so can anyone who installs it.
  minify: false,
  sourcemap: false,
};

await build({
  ...common,
  entryPoints: { content: join(root, "src/content.ts") },
  outdir: dist,
  format: "iife",
});

// Files copied as they are. A missing one fails the build: the manifest names them.
const copies = [
  ["src/hide.css", "hide.css"],
  ["assets/icons", "icons"],
];
for (const [from, to] of copies) {
  const source = join(root, from);
  if (!existsSync(source)) {
    console.error(`build: ${from} is missing`);
    process.exit(1);
  }
  cpSync(source, join(dist, to), { recursive: true });
}

const manifest = JSON.parse(readFileSync(join(root, "manifest.json"), "utf8"));
manifest.version = version;
writeFileSync(join(dist, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`build: dist/ is version ${version}`);

if (process.argv.includes("--zip")) {
  const zip = join(root, `no-yt-shorts-${version}.zip`);
  rmSync(zip, { force: true });
  // The manifest has to sit at the root of the archive, so zip from inside dist/.
  const done = spawnSync("zip", ["-r", "-q", "-X", zip, "."], { cwd: dist, stdio: "inherit" });
  if (done.status !== 0) process.exit(done.status ?? 1);
  console.log(`build: wrote ${zip}`);
}
