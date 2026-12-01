import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

// Builds the site into a temp dir; returns a reader for built files and a cleanup.
export const buildSite = () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "fdaanc-site-"));
  execFileSync("npx", ["eleventy", "--quiet", `--output=${out}`], {
    stdio: "pipe",
  });
  return {
    read: (p) => fs.readFileSync(path.join(out, p), "utf8"),
    bytes: (p) => fs.readFileSync(path.join(out, p)),
    cleanup: () => fs.rmSync(out, { recursive: true, force: true }),
  };
};
