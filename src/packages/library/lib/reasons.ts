import { REPORT_REASONS, type ReportReason } from "./types";

export const isOneOfReasons = (value: unknown): value is ReportReason =>
  typeof value === "string" && (REPORT_REASONS as readonly string[]).includes(value);
