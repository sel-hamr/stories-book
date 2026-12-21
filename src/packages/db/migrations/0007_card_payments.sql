CREATE TABLE "subscription" (
	"account_id" text PRIMARY KEY NOT NULL,
	"plan_version_id" integer NOT NULL,
	"period" text NOT NULL,
	"method" text NOT NULL,
	"locale" text NOT NULL,
	"reference" text NOT NULL,
	"amount_minor" integer NOT NULL,
	"anchor_at" timestamp with time zone NOT NULL,
	"months_paid" integer NOT NULL,
	"credit_months" integer NOT NULL,
	"cancel_at_period_end" boolean DEFAULT false NOT NULL,
	"renewal_attempts" integer DEFAULT 0 NOT NULL,
	"failed_renewals" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "payment_checkout" ADD COLUMN "method" text DEFAULT 'card' NOT NULL;--> statement-breakpoint
ALTER TABLE "payment_checkout" ADD COLUMN "locale" text DEFAULT 'fr' NOT NULL;--> statement-breakpoint
ALTER TABLE "payment_checkout" ADD COLUMN "charge_token" text;--> statement-breakpoint
ALTER TABLE "subscription" ADD CONSTRAINT "subscription_account_id_auth_user_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."auth_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subscription" ADD CONSTRAINT "subscription_plan_version_id_plan_version_id_fk" FOREIGN KEY ("plan_version_id") REFERENCES "public"."plan_version"("id") ON DELETE no action ON UPDATE no action;