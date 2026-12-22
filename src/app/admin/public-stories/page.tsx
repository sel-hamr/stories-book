import type { Metadata } from "next";
import { getAdmin } from "../../../packages/admin/server";
import { AdminPublicStoriesPage } from "../../../packages/admin-pages/index";
import { requireAdmin } from "../guard";
import { hidePublicStory, markReviewed, restorePublicStory } from "./actions";

export const metadata: Metadata = { title: "Public Stories · Admin" };

export default async function Page() {
  await requireAdmin();
  const admin = getAdmin();
  const [toReview, reported, hidden] = await Promise.all([
    admin.toReview(),
    admin.reported(),
    admin.hiddenByAdmin(),
  ]);
  return (
    <AdminPublicStoriesPage
      toReview={toReview}
      reported={reported}
      hidden={hidden}
      actions={{ markReviewed, hide: hidePublicStory, restore: restorePublicStory }}
    />
  );
}
