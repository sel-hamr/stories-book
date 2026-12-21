/** What the dev panel's "Report an issue" drawer sends. */
export interface IssueReport {
  kind: "bug" | "idea";
  title: string;
  /** What happened, or what the idea is. */
  details: string;
  /** For a bug: how to make it happen again. */
  steps?: string;
  /** What should have happened instead. */
  expected?: string;
  /** Where it was filed from, added by the panel. */
  context: {
    url: string;
    account?: string;
    locale?: string;
    colorMode?: string;
    viewport?: string;
    userAgent?: string;
  };
}

export interface IssueDraft {
  title: string;
  body: string;
  labels: string[];
}

export type IssueCheck =
  { ok: true; report: IssueReport } | { ok: false; field: "title" | "details" };

const LABELS: Record<IssueReport["kind"], string> = { bug: "bug", idea: "enhancement" };

/** Trims the report and refuses one without a title or details. */
export function checkReport(report: IssueReport): IssueCheck {
  const title = report.title.trim();
  const details = report.details.trim();
  if (!title || title.length > 200) return { ok: false, field: "title" };
  if (!details) return { ok: false, field: "details" };
  return {
    ok: true,
    report: {
      ...report,
      title,
      details,
      steps: report.steps?.trim() || undefined,
      expected: report.expected?.trim() || undefined,
    },
  };
}

function section(heading: string, text: string | undefined) {
  return text ? [`## ${heading}`, "", text, ""] : [];
}

/** The GitHub issue for a report: a titled body with the page context, labelled for triage. */
export function draftIssue(report: IssueReport): IssueDraft {
  const { context } = report;
  const rows = [
    ["Page", context.url],
    ["Account", context.account],
    ["Language", context.locale],
    ["Colour mode", context.colorMode],
    ["Viewport", context.viewport],
    ["Browser", context.userAgent],
  ].filter((row): row is [string, string] => Boolean(row[1]));
  const body = [
    ...section(report.kind === "bug" ? "What happened" : "The idea", report.details),
    ...section("Steps to reproduce", report.steps),
    ...section(report.kind === "bug" ? "Expected" : "Why", report.expected),
    "## Context",
    "",
    "| | |",
    "| --- | --- |",
    ...rows.map(([key, value]) => `| ${key} | ${value.replaceAll("|", "\\|")} |`),
    "",
    "_Filed from the dev panel._",
  ].join("\n");
  return { title: report.title, body, labels: ["needs-triage", LABELS[report.kind]] };
}
