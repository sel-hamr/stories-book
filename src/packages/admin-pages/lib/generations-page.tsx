"use client";

import type { FailedGeneration } from "../../stories/records";
import { ActionForm, type AdminAction } from "./action-form";
import { AdminFrame } from "./admin-frame";
import { TABLE, when } from "./styles";

export function AdminGenerationsPage({
  failed,
  refund,
}: {
  failed: FailedGeneration[];
  refund: AdminAction;
}) {
  return (
    <AdminFrame
      area="/admin/generations"
      title="Failed Generations"
      lead="Failed Stories are refunded automatically; refund any that wasn't."
    >
      <table className={TABLE}>
        <thead>
          <tr>
            <th>Failed</th>
            <th>Account</th>
            <th>Credits</th>
            <th>AI cost</th>
            <th>Reason</th>
            <th>Refund</th>
          </tr>
        </thead>
        <tbody>
          {failed.map((story) => (
            <tr key={story.id} className="align-top">
              <td>{when(story.finishedAt ?? story.createdAt)}</td>
              <td>
                <a className="underline" href={`/admin/accounts?id=${story.accountId}`}>
                  {story.accountId.slice(0, 8)}
                </a>
              </td>
              <td className="tabular-nums">{story.credits}</td>
              <td className="tabular-nums">${story.costUsd.toFixed(2)}</td>
              <td className="max-w-[40ch] break-words text-muted-foreground">
                {story.failure ?? "—"}
              </td>
              <td>
                {story.refunded ? (
                  "Refunded"
                ) : (
                  <ActionForm action={refund} submit="Refund">
                    <input type="hidden" name="storyId" value={story.id} />
                  </ActionForm>
                )}
              </td>
            </tr>
          ))}
          {failed.length === 0 && (
            <tr>
              <td colSpan={6} className="text-muted-foreground">
                No failed generation.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </AdminFrame>
  );
}
