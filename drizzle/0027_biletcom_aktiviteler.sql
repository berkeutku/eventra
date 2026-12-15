CREATE TABLE "activities" (
	"id" text PRIMARY KEY NOT NULL,
	"source" text DEFAULT 'biletcom' NOT NULL,
	"external_id" text NOT NULL,
	"title" text NOT NULL,
	"slug" text,
	"description" text DEFAULT '' NOT NULL,
	"city" text NOT NULL,
	"city_key" text NOT NULL,
	"venue" text,
	"categories" text DEFAULT '' NOT NULL,
	"image_url" text,
	"ticket_url" text NOT NULL,
	"min_price" integer,
	"is_active" boolean DEFAULT true NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "activities_source_external_unique" UNIQUE("source","external_id"),
	CONSTRAINT "activities_source_check" CHECK ("activities"."source" in ('biletcom'))
);
--> statement-breakpoint
CREATE INDEX "activities_active_city_idx" ON "activities" USING btree ("is_active","city_key");