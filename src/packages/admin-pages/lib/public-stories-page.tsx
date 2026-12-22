"use client";

import type { ModerationItem } from "../../library/moderation";
import { ActionForm, type AdminAction } from "./action-form";
import { AdminFrame } from "./admin-frame";
import { CARD, H2, INPUT, LABEL, when } from "./styles";

export interface PublicStoryActions {
  markReviewed: AdminAction;
  hide: AdminAction;
  restore: AdminAction;
}

const REASONS: Record<ModerationItem["reports"][number]["reason"], string> = {
  inappropriate: "Inappropriate content",
  "no-consent": "My child without consent",
  other: "Other",
};

/** To review (new Public Stories, blocking nothing) and Reports: hide or restore, with a reason. */
export function AdminPublicStoriesPage({
  toReview,
  reported,
  hidden,
  actions,
}: {
  toReview: ModerationItem[];
  reported: ModerationItem[];
  /** Hidden by an Admin, no Report since: restore them here. */
  hidden: ModerationItem[];
  actions: PublicStoryActions;
}) {
  return (
    <AdminFrame
      area="/admin/public-stories"
      title="Public Stories"
      lead="New Public Stories are live at once. Review them, and answer Reports: hide (the owner is emailed) or restore, each with a reason."
    >
      <section className="space-y-4">
        <h2 className={H2}>Reports ({reported.length})</h2>
        {reported.length === 0 && <p className="text-muted-foreground">No open Report.</p>}
        {reported.map((item) => (
          <Item key={item.seriesId} item={item} actions={actions} />
        ))}
      </section>
      <section className="space-y-4">
        <h2 className={H2}>To review ({toReview.length})</h2>
        {toReview.length === 0 && <p className="text-muted-foreground">Nothing to review.</p>}
        {toReview.map((item) => (
          <Item key={item.seriesId} item={item} actions={actions} review />
        ))}
      </section>
      {hidden.length > 0 && (
        <section className="space-y-4">
          <h2 className={H2}>Hidden by an Admin ({hidden.length})</h2>
          {hidden.map((item) => (
            <Item key={item.seriesId} item={item} actions={actions} />
          ))}
        </section>
      )}
    </AdminFrame>
  );
}

function Item({
  item,
  actions,
  review = false,
}: {
  item: ModerationItem;
  actions: PublicStoryActions;
  review?: boolean;
}) {
  const id = <input type="hidden" name="seriesId" value={item.seriesId} />;
  return (
    <article className={CARD}>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <a
          href={`/library/${item.seriesId}`}
          className="text-[17px] font-medium underline"
          dir="auto"
        >
          {item.title}
        </a>
        <p className="text-[13px] text-muted-foreground">
          Published {when(item.publishedAt)} by{" "}
          <a className="underline" href={`/admin/accounts?id=${item.accountId}`}>
            {item.ownerEmail}
          </a>
          {item.ownerBanned && " (banned)"}
          {!item.published && " · unpublished"}
        </p>
      </div>
      {item.hidden && (
        <p className="mt-2 text-[14px] text-coral">
          Hidden {when(item.hidden.at)}{" "}
          {item.hidden.by === "reports" ? "by Reports" : `by an Admin: ${item.hidden.reason ?? ""}`}
        </p>
      )}
      {item.reports.length > 0 && (
        <ul className="mt-3 space-y-1 text-[14px]">
          {item.reports.map((report) => (
            <li key={`${report.createdAt.toISOString()}-${report.reason}`}>
              <span className="font-medium">{REASONS[report.reason]}</span> ·{" "}
              {when(report.createdAt)}
              {report.note && <span className="text-muted-foreground"> · {report.note}</span>}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 flex flex-wrap items-start gap-6">
        {review && (
          <ActionForm action={actions.markReviewed} submit="Mark reviewed">
            {id}
          </ActionForm>
        )}
        {item.hidden ? (
          <ActionForm action={actions.restore} submit="Restore">
            {id}
            <label className="block min-w-[280px]">
              <span className={LABEL}>Reason (kept in the audit log)</span>
              <input name="reason" required maxLength={500} className={INPUT} />
            </label>
          </ActionForm>
        ) : null}
        <ActionForm
          action={actions.hide}
          submit={item.hidden ? "Hide with a reason" : "Hide"}
          danger
        >
          {id}
          <label className="block min-w-[280px]">
            <span className={LABEL}>Reason (emailed to the owner)</span>
            <input name="reason" required maxLength={500} className={INPUT} />
          </label>
        </ActionForm>
      </div>
    </article>
  );
}
