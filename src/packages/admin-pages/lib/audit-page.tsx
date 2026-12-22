"use client";

import type { AuditEntry } from "../../admin/index";
import { AdminFrame } from "./admin-frame";
import { TABLE, when } from "./styles";

const show = (value: unknown) =>
  value === null || value === undefined ? "—" : JSON.stringify(value);

export function AdminAuditPage({ entries }: { entries: AuditEntry[] }) {
  return (
    <AdminFrame
      area="/admin/audit"
      title="Audit log"
      lead="Every admin action, newest first. Never deleted."
    >
      <table className={TABLE}>
        <thead>
          <tr>
            <th>When</th>
            <th>Admin</th>
            <th>Action</th>
            <th>Target</th>
            <th>Before → after</th>
            <th>Reason</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr key={entry.id} className="align-top">
              <td className="whitespace-nowrap">{when(entry.createdAt)}</td>
              <td>
                <bdi>{entry.actorEmail}</bdi>
              </td>
              <td>{entry.action}</td>
              <td className="break-all">{entry.target}</td>
              <td className="max-w-[48ch] font-mono text-[12px] break-words" dir="ltr">
                {show(entry.before)} → {show(entry.after)}
              </td>
              <td>{entry.reason ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </AdminFrame>
  );
}
