CREATE TABLE "payment_checkout" (
	"reference" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"item" text NOT NULL,
	"amount_minor" integer NOT NULL,
	"return_url" text NOT NULL,
	"status" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payment_event" (
	"id" text PRIMARY KEY NOT NULL,
	"reference" text NOT NULL,
	"type" text NOT NULL,
	"amount_minor" integer NOT NULL,
	"received_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "payment_event" ADD CONSTRAINT "payment_event_reference_payment_checkout_reference_fk" FOREIGN KEY ("reference") REFERENCES "public"."payment_checkout"("reference") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "payment_checkout_account_id_idx" ON "payment_checkout" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "payment_event_reference_idx" ON "payment_event" USING btree ("reference");