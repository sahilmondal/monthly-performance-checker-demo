CREATE TYPE "public"."insight_scope" AS ENUM('team_pulse', 'employee_growth');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('manager', 'employee');--> statement-breakpoint
CREATE TABLE "ai_insights" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"scope" "insight_scope" NOT NULL,
	"target_user_id" uuid,
	"period_month" text NOT NULL,
	"payload" jsonb NOT NULL,
	"source_review_count" integer NOT NULL,
	"model" text DEFAULT 'gemini-flash-lite-latest' NOT NULL,
	"generated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"employee_id" uuid NOT NULL,
	"manager_id" uuid NOT NULL,
	"review_month" text NOT NULL,
	"output_quality" smallint NOT NULL,
	"attendance" smallint NOT NULL,
	"teamwork" smallint NOT NULL,
	"overall_score" numeric(3, 2) NOT NULL,
	"comment" text NOT NULL,
	"ai_assisted" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reviews_output_quality_check" CHECK ("reviews"."output_quality" BETWEEN 1 AND 5),
	CONSTRAINT "reviews_attendance_check" CHECK ("reviews"."attendance" BETWEEN 1 AND 5),
	CONSTRAINT "reviews_teamwork_check" CHECK ("reviews"."teamwork" BETWEEN 1 AND 5)
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"employee_code" text NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"role" "user_role" DEFAULT 'employee' NOT NULL,
	"department" text NOT NULL,
	"job_title" text NOT NULL,
	"manager_id" uuid,
	"avatar_initials" text NOT NULL,
	"demo_passcode" text NOT NULL,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_employee_code_unique" UNIQUE("employee_code"),
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "ai_insights" ADD CONSTRAINT "ai_insights_target_user_id_users_id_fk" FOREIGN KEY ("target_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_employee_id_users_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_manager_id_users_id_fk" FOREIGN KEY ("manager_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_manager_id_users_id_fk" FOREIGN KEY ("manager_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ai_insights_scope_period_idx" ON "ai_insights" USING btree ("scope","period_month");--> statement-breakpoint
CREATE UNIQUE INDEX "ai_insights_team_month_uniq" ON "ai_insights" USING btree ("period_month") WHERE "ai_insights"."scope" = 'team_pulse';--> statement-breakpoint
CREATE UNIQUE INDEX "ai_insights_employee_month_uniq" ON "ai_insights" USING btree ("target_user_id","period_month") WHERE "ai_insights"."scope" = 'employee_growth';--> statement-breakpoint
CREATE UNIQUE INDEX "reviews_employee_month_uniq" ON "reviews" USING btree ("employee_id","review_month");--> statement-breakpoint
CREATE INDEX "reviews_month_idx" ON "reviews" USING btree ("review_month");--> statement-breakpoint
CREATE INDEX "reviews_employee_idx" ON "reviews" USING btree ("employee_id","review_month" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "users_role_idx" ON "users" USING btree ("role");--> statement-breakpoint
CREATE INDEX "users_department_idx" ON "users" USING btree ("department");