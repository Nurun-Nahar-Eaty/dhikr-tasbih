import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const swPath = path.join(rootDir, "sw.js");

const now = new Date();
const pad = (n) => String(n).padStart(2, "0");
const stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}-${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}`;
const nextVersion = `tasbih-pwa-v1.4-${stamp}`;

const src = fs.readFileSync(swPath, "utf8");
const updated = src.replace(/const CACHE_VERSION = "[^"]+";/, `const CACHE_VERSION = "${nextVersion}";`);
if (src === updated) {
  throw new Error("Could not find CACHE_VERSION declaration in sw.js");
}

fs.writeFileSync(swPath, updated, "utf8");
console.log(`Updated sw.js CACHE_VERSION to ${nextVersion}`);
