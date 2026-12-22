// The To review and Reports area: hide (reason required, owner emailed) or restore (reason
// required, logged) a Public Story,
// or mark it reviewed. Each change is audited in the same transaction.
import type { Clock } from "../../clock/index";
import type { Database } from "../../db/index";
import { type Email, linkEmail } from "../../email/index";
import { format, getMessages, type Locale } from "../../i18n/index";
import type { AdminIdentity } from "../../identity/accounts";
import { contactOf } from "../../identity/contact";
import {
  createModeration,
  type ModerationItem,
  type ModerationResult,
} from "../../library/moderation";
import { createAuditLog } from "./audit";

export type ModerateResult =
  { kind: "done" } | { kind: "reason-required" } | { kind: "not-found" } | { kind: "unchanged" };

export interface ModerationAdmin {
  toReview(): Promise<ModerationItem[]>;
  reported(): Promise<ModerationItem[]>;
  hiddenByAdmin(): Promise<ModerationItem[]>;
  markReviewed(actor: AdminIdentity, seriesId: string): Promise<ModerateResult>;
  /** Hides it from the library with a reason; the owner is emailed the reason. */
  hidePublicStory(actor: AdminIdentity, seriesId: string, reason: string): Promise<ModerateResult>;
  /** Shows it again, with a reason kept in the audit log. */
  restorePublicStory(
    actor: AdminIdentity,
    seriesId: string,
    reason: string,
  ): Promise<ModerateResult>;
}

export const publicStoryTarget = (seriesId: string) => `public-story:${seriesId}`;

export function createModerationAdmin(deps: {
  db: Database;
  clock: Clock;
  email: Email;
  appUrl: string;
}): ModerationAdmin {
  const { db, clock } = deps;
  const moderation = createModeration({ db, clock });

  /** Runs a moderation change and its audit entry together. */
  const audited = async (
    actor: AdminIdentity,
    seriesId: string,
    action: string,
    run: (tx: Database) => Promise<ModerationResult>,
    reason?: string,
  ) =>
    db.transaction(async (tx) => {
      const result = await run(tx);
      if (result.kind !== "done") return result;
      await createAuditLog({ db: tx, clock }).record(actor, {
        action,
        target: publicStoryTarget(seriesId),
        before: result.before,
        after: result.after,
        reason,
      });
      return result;
    });

  async function emailHidden(seriesId: string, ownerId: string, reason: string) {
    const [item, owner] = await Promise.all([moderation.item(seriesId), contactOf(db, ownerId)]);
    if (!item || !owner) return;
    // The Story's language: the Parent chose it, as for the other Story emails.
    const locale: Locale = item.language;
    const text = getMessages(locale);
    const values = { title: item.title, reason };
    await deps.email.send(
      linkEmail({
        to: owner.email,
        locale,
        subject: format(text.libraryEmails.hidden.subject, values),
        greeting: format(text.accountEmails.greeting, { name: owner.name }),
        body: format(text.libraryEmails.hidden.body, values),
        action: text.libraryEmails.hidden.action,
        url: `${deps.appUrl}/stories`,
      }),
    );
  }

  return {
    toReview: () => moderation.toReview(),
    reported: () => moderation.reported(),
    hiddenByAdmin: () => moderation.hiddenByAdmin(),

    async markReviewed(actor, seriesId) {
      const result = await audited(actor, seriesId, "public-story.review", (tx) =>
        createModeration({ db: tx, clock }).markReviewed(seriesId),
      );
      return { kind: result.kind };
    },

    async hidePublicStory(actor, seriesId, reason) {
      const why = (reason ?? "").trim();
      if (!why) return { kind: "reason-required" };
      const result = await audited(
        actor,
        seriesId,
        "public-story.hide",
        (tx) => createModeration({ db: tx, clock }).hide(seriesId, why),
        why,
      );
      // The email goes once the hide is kept.
      if (result.kind === "done") await emailHidden(seriesId, result.ownerId, why);
      return { kind: result.kind };
    },

    async restorePublicStory(actor, seriesId, reason) {
      const why = (reason ?? "").trim();
      if (!why) return { kind: "reason-required" };
      const result = await audited(
        actor,
        seriesId,
        "public-story.restore",
        (tx) => createModeration({ db: tx, clock }).restore(seriesId),
        why,
      );
      return { kind: result.kind };
    },
  };
}
