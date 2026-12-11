import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const pkgPath = path.join(rootDir, "package.json");
const lockPath = path.join(rootDir, "package-lock.json");

const mode = (process.argv[2] || "patch").toLowerCase();
const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
const parts = String(pkg.version || "1.0.0")
  .split(".")
  .map((n) => Number.parseInt(n, 10) || 0);

while (parts.length < 3) parts.push(0);

if (mode === "major") {
  parts[0] += 1;
  parts[1] = 0;
  parts[2] = 0;
} else if (mode === "minor") {
  parts[1] += 1;
  parts[2] = 0;
} else {
  parts[2] += 1;
}

const nextVersion = parts.slice(0, 3).join(".");
const prevVersion = pkg.version;
pkg.version = nextVersion;
fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + "\n", "utf8");

if (fs.existsSync(lockPath)) {
  try {
    const lock = JSON.parse(fs.readFileSync(lockPath, "utf8"));
    lock.version = nextVersion;
    if (lock.packages && lock.packages[""]) {
      lock.packages[""].version = nextVersion;
    }
    fs.writeFileSync(lockPath, JSON.stringify(lock, null, 2) + "\n", "utf8");
  } catch {
    // ignore lockfile update failure
  }
}

console.log(`cineflow-web version bumped: ${prevVersion} -> ${nextVersion}`);
