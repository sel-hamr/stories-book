CREATE TABLE "billing_account" (
	"account_id" text PRIMARY KEY NOT NULL,
	"plan_version_id" integer NOT NULL,
	"enrolled_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "billing_override" (
	"account_id" text PRIMARY KEY NOT NULL,
	"features" jsonb NOT NULL,
	"reason" text NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "child_profile" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"first_name" text NOT NULL,
	"birth_date" date NOT NULL,
	"preferences" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "credit_cost" (
	"action" text PRIMARY KEY NOT NULL,
	"credits" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "credit_entry" (
	"id" serial PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"kind" text NOT NULL,
	"bucket" text NOT NULL,
	"credits" integer NOT NULL,
	"reason" text NOT NULL,
	"spend_id" text,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "credit_pack" (
	"id" text PRIMARY KEY NOT NULL,
	"credits" integer NOT NULL,
	"price_minor" integer NOT NULL,
	"active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "plan" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "plan_version" (
	"id" serial PRIMARY KEY NOT NULL,
	"plan_id" text NOT NULL,
	"version" integer NOT NULL,
	"status" text NOT NULL,
	"published_at" timestamp with time zone,
	"price_monthly_minor" integer NOT NULL,
	"price_yearly_minor" integer NOT NULL,
	"welcome_credits" integer NOT NULL,
	"monthly_credits" integer NOT NULL,
	"hd" boolean NOT NULL,
	"narration" boolean NOT NULL,
	"clean_pdf" boolean NOT NULL,
	"child_profile_cap" integer NOT NULL,
	"story_lengths" text[] NOT NULL,
	"printed_book_discount_percent" integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE "billing_account" ADD CONSTRAINT "billing_account_account_id_auth_user_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."auth_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "billing_account" ADD CONSTRAINT "billing_account_plan_version_id_plan_version_id_fk" FOREIGN KEY ("plan_version_id") REFERENCES "public"."plan_version"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "billing_override" ADD CONSTRAINT "billing_override_account_id_auth_user_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."auth_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "child_profile" ADD CONSTRAINT "child_profile_account_id_auth_user_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."auth_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "credit_entry" ADD CONSTRAINT "credit_entry_account_id_auth_user_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."auth_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plan_version" ADD CONSTRAINT "plan_version_plan_id_plan_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."plan"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "child_profile_account_id_idx" ON "child_profile" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "credit_entry_account_id_idx" ON "credit_entry" USING btree ("account_id");--> statement-breakpoint
CREATE UNIQUE INDEX "credit_entry_spend_idx" ON "credit_entry" USING btree ("spend_id","kind","bucket");--> statement-breakpoint
CREATE UNIQUE INDEX "plan_version_plan_id_version_idx" ON "plan_version" USING btree ("plan_id","version");