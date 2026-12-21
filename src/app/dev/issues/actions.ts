"use server";

import { notFound } from "next/navigation";
import { checkReport, draftIssue, type IssueReport } from "../../../packages/dev-tools/index";
import { fileIssue } from "../../../packages/dev-tools/server";
import { devLoginEnabled } from "../../../packages/identity/dev-login";

/** Files a dev panel report as a GitHub issue. Development only, like the dev login. */
export async function reportIssue(report: IssueReport) {
  if (!devLoginEnabled()) notFound();
  const checked = checkReport(report);
  if (!checked.ok) return { error: checked.field };
  try {
    return { url: await fileIssue(draftIssue(checked.report)) };
  } catch (error) {
    return { error: "github" as const, message: error instanceof Error ? error.message : "" };
  }
}
