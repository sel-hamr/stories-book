#!/usr/bin/env node
// Fails if any source file is larger than MAX_TOKENS (estimated).
// Estimate: ~4 characters per token. Rough, fast, no dependencies.
//
// Usage:
//   node scripts/check-tokens.mjs            # check every git-tracked + untracked file
//   node scripts/check-tokens.mjs a.ts b.ts  # check only these files (pre-commit)

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";

const MAX_TOKENS = 5000;
const CHARS_PER_TOKEN = 4;

// Generated or vendored files: size is not something we control.
const IGNORE = [
  /(^|\/)package-lock\.json$/,
  /(^|\/)pnpm-lock\.yaml$/,
  /(^|\/)yarn\.lock$/,
  /(^|\/)skills-lock\.json$/,
  /^\.agents\//,
  /^\.claude\//,
  /(^|\/)dist\//,
  /(^|\/)\.next\//,
  /(^|\/)next-env\.d\.ts$/,
  // drizzle-kit snapshots: generated, and each one holds the whole schema.
  /(^|\/)migrations\/meta\/\d+_snapshot\.json$/,
  /\.(png|jpe?g|gif|webp|ico|svg|woff2?|ttf|otf|mp4|webm|pdf|zip)$/i,
];

function listFiles() {
  const out = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], {
    encoding: "utf8",
  });
  return out.split("\n").filter(Boolean);
}

const args = process.argv.slice(2);
const files = (args.length > 0 ? args : listFiles())
  .map((f) => f.replaceAll("\\", "/"))
  .filter((f) => !IGNORE.some((re) => re.test(f)))
  .filter((f) => existsSync(f) && statSync(f).isFile());

const offenders = [];
for (const file of files) {
  const tokens = Math.ceil(readFileSync(file, "utf8").length / CHARS_PER_TOKEN);
  if (tokens > MAX_TOKENS) offenders.push({ file, tokens });
}

if (offenders.length > 0) {
  console.error(
    `✘ ${offenders.length} file(s) over ${MAX_TOKENS} tokens (~${MAX_TOKENS * CHARS_PER_TOKEN} chars):`,
  );
  for (const { file, tokens } of offenders) console.error(`  ${file}: ~${tokens} tokens`);
  console.error("Split the file into smaller modules.");
  process.exit(1);
}
console.log(`✔ ${files.length} file(s) under ${MAX_TOKENS} tokens`);
