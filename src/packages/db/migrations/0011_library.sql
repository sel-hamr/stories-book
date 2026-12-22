CREATE TABLE "public_report" (
	"id" serial PRIMARY KEY NOT NULL,
	"series_id" text NOT NULL,
	"reason" text NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"reporter" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"resolved_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "public_series" (
	"series_id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"published" boolean NOT NULL,
	"published_at" timestamp with time zone NOT NULL,
	"names" jsonb NOT NULL,
	"title" text NOT NULL,
	"language" text NOT NULL,
	"theme" text,
	"tone" text NOT NULL,
	"reading_level" text NOT NULL,
	"reviewed_at" timestamp with time zone,
	"hidden_at" timestamp with time zone,
	"hidden_by" text,
	"hidden_reason" text
);
--> statement-breakpoint
ALTER TABLE "story_series" ADD COLUMN "remix_of" text;--> statement-breakpoint
ALTER TABLE "story_series" ADD COLUMN "remix_origin" text;--> statement-breakpoint
ALTER TABLE "public_report" ADD CONSTRAINT "public_report_series_id_public_series_series_id_fk" FOREIGN KEY ("series_id") REFERENCES "public"."public_series"("series_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "public_series" ADD CONSTRAINT "public_series_series_id_story_series_id_fk" FOREIGN KEY ("series_id") REFERENCES "public"."story_series"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "public_series" ADD CONSTRAINT "public_series_account_id_auth_user_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."auth_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "public_report_series_id_idx" ON "public_report" USING btree ("series_id");--> statement-breakpoint
CREATE INDEX "public_report_reporter_idx" ON "public_report" USING btree ("reporter","created_at");--> statement-breakpoint
CREATE INDEX "public_report_open_idx" ON "public_report" USING btree ("series_id") WHERE "public_report"."resolved_at" is null;--> statement-breakpoint
CREATE INDEX "public_series_published_at_idx" ON "public_series" USING btree ("published_at");