-- Starting values (provisional, admin-editable later): Free and Pro, their first published Plan
-- Versions, Credit costs per action and the Credit Pack. Prices are in minor units (centimes).
INSERT INTO "plan" ("id", "name") VALUES ('free', 'Free'), ('pro', 'Pro');
--> statement-breakpoint
INSERT INTO "plan_version" (
	"plan_id", "version", "status", "published_at", "price_monthly_minor", "price_yearly_minor",
	"welcome_credits", "monthly_credits", "hd", "narration", "clean_pdf", "child_profile_cap",
	"story_lengths", "printed_book_discount_percent"
) VALUES
	('free', 1, 'published', now(), 0, 0, 2, 0, false, false, false, 1, '{short,medium,long}', 0),
	('pro', 1, 'published', now(), 9900, 99000, 0, 8, true, true, true, 4, '{short,medium,long}', 15);
--> statement-breakpoint
INSERT INTO "credit_cost" ("action", "credits") VALUES
	('story-short', 1), ('story-medium', 2), ('story-long', 2), ('narration', 1);
--> statement-breakpoint
INSERT INTO "credit_pack" ("id", "credits", "price_minor") VALUES ('pack-5', 5, 5900);
--> statement-breakpoint
-- Accounts that signed up before billing existed join Free with its welcome Credits, like new ones.
INSERT INTO "billing_account" ("account_id", "plan_version_id", "enrolled_at")
SELECT "auth_user"."id", "plan_version"."id", now()
FROM "auth_user", "plan_version"
WHERE "plan_version"."plan_id" = 'free' AND "plan_version"."version" = 1;
--> statement-breakpoint
INSERT INTO "credit_entry" ("account_id", "kind", "bucket", "credits", "reason", "created_at")
SELECT "account_id", 'grant', 'plan', 2, 'welcome', now() FROM "billing_account";
