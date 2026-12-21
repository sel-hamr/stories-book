import { describe, expect, it } from "vitest";
import { checkReport, draftIssue, type IssueReport } from "../index";
import { fileIssue } from "../server";

const report: IssueReport = {
  kind: "bug",
  title: "  Drawer does not close  ",
  details: "Clicking outside keeps it open.",
  steps: "1. Open Child Profiles\n2. Click the backdrop",
  expected: "",
  context: {
    url: "http://localhost:3000/account",
    account: "pro@test.storiesbook.local",
    locale: "en",
  },
};

describe("dev-tools: report an issue from the dev panel", () => {
  it("trims the report and drops empty sections", () => {
    const checked = checkReport(report);
    expect(checked).toMatchObject({
      ok: true,
      report: { title: "Drawer does not close", expected: undefined },
    });
  });

  it("refuses a report without a title or details", () => {
    expect(checkReport({ ...report, title: " " })).toEqual({ ok: false, field: "title" });
    expect(checkReport({ ...report, details: "" })).toEqual({ ok: false, field: "details" });
  });

  it("drafts a bug with its steps, the page context and triage labels", () => {
    const checked = checkReport(report);
    if (!checked.ok) throw new Error("expected a valid report");
    const draft = draftIssue(checked.report);
    expect(draft.labels).toEqual(["needs-triage", "bug"]);
    expect(draft.body).toContain("## What happened");
    expect(draft.body).toContain("## Steps to reproduce");
    expect(draft.body).not.toContain("## Expected");
    expect(draft.body).toContain("| Page | http://localhost:3000/account |");
  });

  it("labels an idea as an enhancement", () => {
    expect(draftIssue({ ...report, kind: "idea" }).labels).toEqual(["needs-triage", "enhancement"]);
  });

  it("files through gh with the body on stdin, and answers the issue URL", async () => {
    const calls: { args: string[]; input: string }[] = [];
    const url = await fileIssue(
      { title: "T", body: "B", labels: ["bug"] },
      async (_, args, input) => {
        calls.push({ args, input });
        return "https://github.com/sel-hamr/stories-book/issues/42\n";
      },
    );
    expect(url).toBe("https://github.com/sel-hamr/stories-book/issues/42");
    expect(calls[0]?.args).toEqual([
      "issue",
      "create",
      "--title",
      "T",
      "--body-file",
      "-",
      "--label",
      "bug",
    ]);
    expect(calls[0]?.input).toBe("B");
  });

  it("fails when gh answers something other than a URL", async () => {
    await expect(
      fileIssue({ title: "T", body: "B", labels: [] }, async () => "oops"),
    ).rejects.toThrow();
  });
});
