CREATE TABLE "audit_entry" (
	"id" serial PRIMARY KEY NOT NULL,
	"actor_id" text NOT NULL,
	"actor_email" text NOT NULL,
	"action" text NOT NULL,
	"target" text NOT NULL,
	"before" jsonb,
	"after" jsonb,
	"reason" text,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "auth_two_factor" (
	"id" text PRIMARY KEY NOT NULL,
	"secret" text NOT NULL,
	"backup_codes" text NOT NULL,
	"user_id" text NOT NULL,
	"verified" boolean DEFAULT true,
	"failed_verification_count" integer DEFAULT 0,
	"locked_until" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "catalogue_item" (
	"kind" text NOT NULL,
	"id" text NOT NULL,
	"labels" jsonb NOT NULL,
	"prompt" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "catalogue_item_kind_id_pk" PRIMARY KEY("kind","id")
);
--> statement-breakpoint
ALTER TABLE "auth_session" ADD COLUMN "two_factor_verified" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "auth_user" ADD COLUMN "two_factor_enabled" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "auth_user" ADD COLUMN "admin" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "auth_user" ADD COLUMN "banned" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "billing_account" ADD COLUMN "pending_plan_version_id" integer;--> statement-breakpoint
ALTER TABLE "billing_account" ADD COLUMN "pending_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "subscription" ADD COLUMN "suspended" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "auth_two_factor" ADD CONSTRAINT "auth_two_factor_user_id_auth_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."auth_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "audit_entry_created_at_idx" ON "audit_entry" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "auth_two_factor_user_id_idx" ON "auth_two_factor" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "auth_two_factor_secret_idx" ON "auth_two_factor" USING btree ("secret");--> statement-breakpoint
ALTER TABLE "billing_account" ADD CONSTRAINT "billing_account_pending_plan_version_id_plan_version_id_fk" FOREIGN KEY ("pending_plan_version_id") REFERENCES "public"."plan_version"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
-- The catalogue starts with what used to be code constants. `prompt` is what the AI is told.
INSERT INTO "catalogue_item" ("kind", "id", "labels", "prompt", "position") VALUES
	('style', 'watercolor', '{"fr":"Aquarelle","en":"Watercolor","ar":"ألوان مائية"}', 'watercolor', 1),
	('style', 'cartoon', '{"fr":"Dessin animé","en":"Cartoon","ar":"كرتون"}', 'cartoon', 2),
	('style', 'storybook', '{"fr":"Livre d''images classique","en":"Classic storybook","ar":"كتاب مصوّر كلاسيكي"}', 'storybook', 3),
	('style', 'paper-cut', '{"fr":"Papier découpé","en":"Paper cut","ar":"قصاصات ورق"}', 'paper-cut', 4),
	('tone', 'adventure', '{"fr":"Aventure","en":"Adventure","ar":"مغامرة"}', 'adventure', 1),
	('tone', 'funny', '{"fr":"Drôle","en":"Funny","ar":"مضحكة"}', 'funny', 2),
	('tone', 'bedtime', '{"fr":"Pour s''endormir","en":"Bedtime","ar":"قبل النوم"}', 'bedtime', 3),
	('tone', 'learning', '{"fr":"Pour apprendre","en":"Learning","ar":"تعليمية"}', 'learning', 4),
	('theme', 'space', '{"fr":"Voyage dans l''espace","en":"Space trip","ar":"رحلة إلى الفضاء"}', 'A trip to the stars: the children fly a little rocket, visit a friendly planet and help a lost star find its place in the sky.', 1),
	('theme', 'ocean', '{"fr":"Sous la mer","en":"Under the sea","ar":"تحت البحر"}', 'Under the sea: the children explore a coral reef, befriend the creatures living there and help keep their home clean.', 2),
	('theme', 'forest', '{"fr":"Forêt enchantée","en":"Enchanted forest","ar":"الغابة المسحورة"}', 'A walk in an enchanted forest where the trees whisper, the animals talk and a gentle mystery waits to be solved.', 3),
	('theme', 'dinosaurs', '{"fr":"Dinosaures","en":"Dinosaurs","ar":"الديناصورات"}', 'A visit to the land of friendly dinosaurs, where the children help a baby dinosaur find its family.', 4),
	('theme', 'pirates', '{"fr":"Gentils pirates","en":"Kind pirates","ar":"القراصنة الطيبون"}', 'A kind pirate crew sails to a treasure island; the treasure turns out to be something to share.', 5),
	('theme', 'magic-school', '{"fr":"École de magie","en":"Magic school","ar":"مدرسة السحر"}', 'The first day at a school of magic, where spells go funnily wrong and friendship is the best magic of all.', 6);
