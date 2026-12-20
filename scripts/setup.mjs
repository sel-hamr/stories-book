#!/usr/bin/env node
// Runs scripts/setup-wizard.sh with a real bash. On Windows, plain `bash` can be the WSL
// launcher, which can't see this folder's tools, so Git Bash is used instead.

import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";

function findBash() {
  if (process.platform !== "win32") return "bash";
  const roots = [
    process.env.ProgramFiles,
    process.env["ProgramFiles(x86)"],
    process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, "Programs"),
  ];
  for (const root of roots.filter(Boolean)) {
    const candidate = join(root, "Git", "bin", "bash.exe");
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

const bash = findBash();
if (!bash) {
  console.error(
    "Git Bash was not found. Install Git for Windows (https://git-scm.com/download/win), then run `npm run setup` again.",
  );
  process.exit(1);
}
const result = spawnSync(bash, ["scripts/setup-wizard.sh", ...process.argv.slice(2)], {
  stdio: "inherit",
});
process.exit(result.status ?? 1);
