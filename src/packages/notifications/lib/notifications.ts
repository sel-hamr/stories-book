import { and, desc, eq, isNull } from "drizzle-orm";
import type { Clock } from "../../clock/index";
import type { Database } from "../../db/index";
import { notification } from "../../db/schema";

export type NotificationKind = "story-ready" | "story-failed";

export interface Notification {
  id: string;
  kind: NotificationKind;
  storyId: string | null;
  createdAt: Date;
}

export interface Notifications {
  add(accountId: string, kind: NotificationKind, storyId: string): Promise<void>;
  /** Unread notifications, newest first. */
  unread(accountId: string): Promise<Notification[]>;
  /** Marks every notification of the Account read. */
  markAllRead(accountId: string): Promise<void>;
}

export function createNotifications({ db, clock }: { db: Database; clock: Clock }): Notifications {
  return {
    async add(accountId, kind, storyId) {
      await db
        .insert(notification)
        .values({ id: crypto.randomUUID(), accountId, kind, storyId, createdAt: clock.now() });
    },
    async unread(accountId) {
      return db
        .select({
          id: notification.id,
          kind: notification.kind,
          storyId: notification.storyId,
          createdAt: notification.createdAt,
        })
        .from(notification)
        .where(and(eq(notification.accountId, accountId), isNull(notification.readAt)))
        .orderBy(desc(notification.createdAt), desc(notification.id));
    },
    async markAllRead(accountId) {
      await db
        .update(notification)
        .set({ readAt: clock.now() })
        .where(and(eq(notification.accountId, accountId), isNull(notification.readAt)));
    },
  };
}
