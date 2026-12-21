ALTER TABLE "story" ADD COLUMN "theme" text;--> statement-breakpoint
ALTER TABLE "story" ADD COLUMN "secondary_characters" text[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "story" ADD COLUMN "hd" boolean DEFAULT false NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "story_series_chapter_idx" ON "story" USING btree ("series_id","chapter");