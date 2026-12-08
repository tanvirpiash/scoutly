CREATE TYPE "public"."designation" AS ENUM('Security', 'Manager', 'Caretaker', 'Floating');--> statement-breakpoint
CREATE TYPE "public"."lead_result" AS ENUM('Pending', 'Won', 'Lost', 'Closed');--> statement-breakpoint
CREATE TYPE "public"."lead_status" AS ENUM('Pending', 'Verified', 'Rejected');--> statement-breakpoint
CREATE TYPE "public"."lead_type" AS ENUM('Buyer', 'Seller', 'Tenant', 'Landlord');--> statement-breakpoint
CREATE TYPE "public"."media_status" AS ENUM('Active', 'Inactive');--> statement-breakpoint
CREATE TYPE "public"."mobile_banking" AS ENUM('bKash', 'Nagad', 'Rocket', 'Upay');--> statement-breakpoint
CREATE TYPE "public"."payable_lead_status" AS ENUM('Unpaid', 'Paid');--> statement-breakpoint
CREATE TYPE "public"."payable_status" AS ENUM('open', 'paid');--> statement-breakpoint
CREATE TYPE "public"."payable_type" AS ENUM('regular', 'bonus');--> statement-breakpoint
CREATE TYPE "public"."payment_type" AS ENUM('Regular', 'Cash', 'Bonus');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('user', 'admin', 'superadmin');--> statement-breakpoint
CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"password" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "files" (
	"id" serial PRIMARY KEY NOT NULL,
	"purpose" text NOT NULL,
	"path" text NOT NULL,
	"original_name" text NOT NULL,
	"mime_type" text NOT NULL,
	"size" integer NOT NULL,
	"extension" text NOT NULL,
	"fileable_id" integer NOT NULL,
	"fileable_type" text NOT NULL,
	"is_viewed" boolean DEFAULT false NOT NULL,
	"extra_data" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_by" text,
	"updated_by" text,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "leads" (
	"id" serial PRIMARY KEY NOT NULL,
	"uuid" text NOT NULL,
	"media_id" integer NOT NULL,
	"name" text NOT NULL,
	"phone" text NOT NULL,
	"address" text NOT NULL,
	"type" "lead_type" NOT NULL,
	"status" "lead_status" DEFAULT 'Pending' NOT NULL,
	"result" "lead_result" DEFAULT 'Pending' NOT NULL,
	"amount" numeric(14, 2) DEFAULT '0' NOT NULL,
	"note" text,
	"verified_at" timestamp with time zone,
	"rejected_at" timestamp with time zone,
	"won_at" timestamp with time zone,
	"closed_at" timestamp with time zone,
	"created_by" text,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "leads_uuid_unique" UNIQUE("uuid")
);
--> statement-breakpoint
CREATE TABLE "media" (
	"id" serial PRIMARY KEY NOT NULL,
	"uuid" text NOT NULL,
	"name" text NOT NULL,
	"phone" text NOT NULL,
	"designation" "designation" NOT NULL,
	"mobile_banking" "mobile_banking" NOT NULL,
	"mobile_banking_number" text NOT NULL,
	"address" text NOT NULL,
	"status" "media_status" DEFAULT 'Active' NOT NULL,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL,
	"nid_number" text,
	"password_hash" text,
	"created_by" text,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "media_payable_leads" (
	"id" serial PRIMARY KEY NOT NULL,
	"lead_id" integer NOT NULL,
	"media_payable_id" integer NOT NULL,
	"amount" numeric(14, 2) NOT NULL,
	"payment_status" "payable_lead_status" DEFAULT 'Unpaid' NOT NULL,
	"paid_at" timestamp with time zone,
	"payment_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "media_payables" (
	"id" serial PRIMARY KEY NOT NULL,
	"media_id" integer NOT NULL,
	"payment_type" "payable_type" NOT NULL,
	"status" "payable_status" DEFAULT 'open' NOT NULL,
	"paid_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payments" (
	"id" serial PRIMARY KEY NOT NULL,
	"media_id" integer NOT NULL,
	"payment_type" "payment_type" NOT NULL,
	"amount" numeric(14, 2) NOT NULL,
	"banking_type" text,
	"banking_number" text,
	"transaction_id" text,
	"transaction_date" timestamp with time zone,
	"media_payable_id" integer,
	"lead_id" integer,
	"remarks" text,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"token" text NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"id" serial PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"value" text NOT NULL,
	"created_by" text,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "settings_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"role" "user_role" DEFAULT 'admin' NOT NULL,
	"phone" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leads" ADD CONSTRAINT "leads_media_id_media_id_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media_payable_leads" ADD CONSTRAINT "media_payable_leads_lead_id_leads_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."leads"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media_payable_leads" ADD CONSTRAINT "media_payable_leads_media_payable_id_media_payables_id_fk" FOREIGN KEY ("media_payable_id") REFERENCES "public"."media_payables"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media_payables" ADD CONSTRAINT "media_payables_media_id_media_id_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_media_id_media_id_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_media_payable_id_media_payables_id_fk" FOREIGN KEY ("media_payable_id") REFERENCES "public"."media_payables"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_lead_id_leads_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."leads"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "account_user_id_idx" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "files_fileable_idx" ON "files" USING btree ("fileable_type","fileable_id","purpose");--> statement-breakpoint
CREATE INDEX "leads_media_idx" ON "leads" USING btree ("media_id");--> statement-breakpoint
CREATE UNIQUE INDEX "media_uuid_active_uq" ON "media" USING btree ("uuid") WHERE "media"."deleted_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "media_phone_active_uq" ON "media" USING btree ("phone") WHERE "media"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX "mpl_lead_idx" ON "media_payable_leads" USING btree ("lead_id");--> statement-breakpoint
CREATE INDEX "mpl_payable_idx" ON "media_payable_leads" USING btree ("media_payable_id");--> statement-breakpoint
CREATE UNIQUE INDEX "media_payables_open_uq" ON "media_payables" USING btree ("media_id","payment_type") WHERE "media_payables"."status" = 'open';--> statement-breakpoint
CREATE INDEX "payments_media_idx" ON "payments" USING btree ("media_id");--> statement-breakpoint
CREATE INDEX "payments_type_idx" ON "payments" USING btree ("payment_type");--> statement-breakpoint
CREATE INDEX "session_user_id_idx" ON "session" USING btree ("user_id");