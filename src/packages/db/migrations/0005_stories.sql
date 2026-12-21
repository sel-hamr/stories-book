CREATE TABLE "consent" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"type" text NOT NULL,
	"details" jsonb NOT NULL,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notification" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"kind" text NOT NULL,
	"story_id" text,
	"created_at" timestamp with time zone NOT NULL,
	"read_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "story" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"series_id" text NOT NULL,
	"chapter" integer NOT NULL,
	"mode" text NOT NULL,
	"prompt" text NOT NULL,
	"length" text NOT NULL,
	"reading_level" text NOT NULL,
	"illustration_style" text NOT NULL,
	"tone" text NOT NULL,
	"language" text NOT NULL,
	"status" text NOT NULL,
	"title" text,
	"credits" integer NOT NULL,
	"spend_id" text NOT NULL,
	"cost_usd" double precision DEFAULT 0 NOT NULL,
	"failure" text,
	"lease_until" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL,
	"finished_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "story_child" (
	"story_id" text NOT NULL,
	"position" integer NOT NULL,
	"child_profile_id" text,
	"first_name" text NOT NULL,
	"age" integer NOT NULL,
	"preferences" text NOT NULL,
	"photo_key" text,
	"avatar_key" text,
	CONSTRAINT "story_child_story_id_position_pk" PRIMARY KEY("story_id","position")
);
--> statement-breakpoint
CREATE TABLE "story_page" (
	"story_id" text NOT NULL,
	"number" integer NOT NULL,
	"text" text NOT NULL,
	"illustration" text NOT NULL,
	"image_key" text,
	CONSTRAINT "story_page_story_id_number_pk" PRIMARY KEY("story_id","number")
);
--> statement-breakpoint
CREATE TABLE "story_series" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "notification" ADD CONSTRAINT "notification_account_id_auth_user_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."auth_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification" ADD CONSTRAINT "notification_story_id_story_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."story"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story" ADD CONSTRAINT "story_account_id_auth_user_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."auth_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story" ADD CONSTRAINT "story_series_id_story_series_id_fk" FOREIGN KEY ("series_id") REFERENCES "public"."story_series"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_child" ADD CONSTRAINT "story_child_story_id_story_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."story"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_child" ADD CONSTRAINT "story_child_child_profile_id_child_profile_id_fk" FOREIGN KEY ("child_profile_id") REFERENCES "public"."child_profile"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_page" ADD CONSTRAINT "story_page_story_id_story_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."story"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_series" ADD CONSTRAINT "story_series_account_id_auth_user_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."auth_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "consent_account_id_idx" ON "consent" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "notification_account_id_idx" ON "notification" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "story_account_id_idx" ON "story" USING btree ("account_id");