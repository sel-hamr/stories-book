CREATE TABLE "printed_book" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"series_id" text NOT NULL,
	"story_ids" text[] NOT NULL,
	"title" text NOT NULL,
	"payment" text NOT NULL,
	"status" text NOT NULL,
	"locale" text NOT NULL,
	"book_minor" integer NOT NULL,
	"discount_percent" integer NOT NULL,
	"delivery_minor" integer NOT NULL,
	"total_minor" integer NOT NULL,
	"due_online_minor" integer NOT NULL,
	"paid_reference" text,
	"recipient" text NOT NULL,
	"phone" text NOT NULL,
	"address" text NOT NULL,
	"city" text NOT NULL,
	"carrier" text,
	"tracking_number" text,
	"cash_collected_at" timestamp with time zone,
	"cancel_reason" text,
	"parcel_refused" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"status_changed_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "plan_version" ADD COLUMN "printed_book_price_minor" integer DEFAULT 24900 NOT NULL;--> statement-breakpoint
ALTER TABLE "printed_book" ADD CONSTRAINT "printed_book_account_id_auth_user_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."auth_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "printed_book_account_id_idx" ON "printed_book" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "printed_book_status_idx" ON "printed_book" USING btree ("status");