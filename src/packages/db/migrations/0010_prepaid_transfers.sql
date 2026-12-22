CREATE TABLE "payment_transfer" (
	"reference" text PRIMARY KEY NOT NULL,
	"receipt_key" text,
	"receipt_type" text,
	"declared_amount_minor" integer,
	"declared_paid_on" date,
	"submitted_at" timestamp with time zone,
	"decided_at" timestamp with time zone,
	"rejection_reason" text,
	"receipt_deleted_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "subscription" ADD COLUMN "reminded_months" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "payment_transfer" ADD CONSTRAINT "payment_transfer_reference_payment_checkout_reference_fk" FOREIGN KEY ("reference") REFERENCES "public"."payment_checkout"("reference") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "payment_transfer_submitted_at_idx" ON "payment_transfer" USING btree ("submitted_at");