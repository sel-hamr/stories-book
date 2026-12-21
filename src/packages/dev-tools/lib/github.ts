import { execFile } from "node:child_process";
import type { IssueDraft } from "./issue";

/** Runs a command with arguments (no shell) and answers its stdout. */
export type Run = (command: string, args: string[], input: string) => Promise<string>;

const runFile: Run = (command, args, input) =>
  new Promise((resolve, reject) => {
    const child = execFile(command, args, { timeout: 30_000 }, (error, stdout, stderr) => {
      if (error) reject(new Error(stderr.trim() || error.message));
      else resolve(stdout);
    });
    child.stdin?.end(input);
  });

/**
 * Files the issue with the GitHub CLI, signed in as the developer, in the repo of the working
 * directory. Answers the new issue's URL.
 */
export async function fileIssue(draft: IssueDraft, run: Run = runFile): Promise<string> {
  const args = ["issue", "create", "--title", draft.title, "--body-file", "-"];
  for (const label of draft.labels) args.push("--label", label);
  const stdout = await run("gh", args, draft.body);
  const url = stdout.trim().split("\n").pop() ?? "";
  if (!url.startsWith("https://")) throw new Error(`gh answered: ${stdout.trim()}`);
  return url;
}
