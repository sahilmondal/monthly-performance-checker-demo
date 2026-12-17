import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

/* ------------------------------------------------------------------ */
/* Enums                                                              */
/* ------------------------------------------------------------------ */

export const userRoleEnum = pgEnum("user_role", ["manager", "employee"]);

export const insightScopeEnum = pgEnum("insight_scope", [
  "team_pulse",
  "employee_growth",
]);

export type UserRole = (typeof userRoleEnum.enumValues)[number];
export type InsightScope = (typeof insightScopeEnum.enumValues)[number];

/* ------------------------------------------------------------------ */
/* users                                                              */
/* ------------------------------------------------------------------ */

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    employeeCode: text("employee_code").notNull().unique(),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    role: userRoleEnum("role").notNull().default("employee"),
    department: text("department").notNull(),
    jobTitle: text("job_title").notNull(),
    managerId: uuid("manager_id").references((): AnyPgColumn => users.id, {
      onDelete: "set null",
    }),
    avatarInitials: text("avatar_initials").notNull(),
    demoPasscode: text("demo_passcode").notNull(),
    joinedAt: timestamp("joined_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("users_role_idx").on(table.role),
    index("users_department_idx").on(table.department),
  ],
);

/* ------------------------------------------------------------------ */
/* reviews                                                            */
/* ------------------------------------------------------------------ */

export const reviews = pgTable(
  "reviews",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    employeeId: uuid("employee_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    managerId: uuid("manager_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    reviewMonth: text("review_month").notNull(),
    outputQuality: smallint("output_quality").notNull(),
    attendance: smallint("attendance").notNull(),
    teamwork: smallint("teamwork").notNull(),
    overallScore: numeric("overall_score", { precision: 3, scale: 2 }).notNull(),
    comment: text("comment").notNull(),
    aiAssisted: boolean("ai_assisted").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("reviews_employee_month_uniq").on(
      table.employeeId,
      table.reviewMonth,
    ),
    index("reviews_month_idx").on(table.reviewMonth),
    index("reviews_employee_idx").on(table.employeeId, table.reviewMonth.desc()),
    check(
      "reviews_output_quality_check",
      sql`${table.outputQuality} BETWEEN 1 AND 5`,
    ),
    check(
      "reviews_attendance_check",
      sql`${table.attendance} BETWEEN 1 AND 5`,
    ),
    check("reviews_teamwork_check", sql`${table.teamwork} BETWEEN 1 AND 5`),
  ],
);

/* ------------------------------------------------------------------ */
/* ai_insights                                                        */
/* ------------------------------------------------------------------ */

export const aiInsights = pgTable(
  "ai_insights",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    scope: insightScopeEnum("scope").notNull(),
    targetUserId: uuid("target_user_id").references(() => users.id, {
      onDelete: "cascade",
    }),
    periodMonth: text("period_month").notNull(),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
    sourceReviewCount: integer("source_review_count").notNull(),
    model: text("model").notNull().default("gemini-flash-lite-latest"),
    generatedAt: timestamp("generated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("ai_insights_scope_period_idx").on(table.scope, table.periodMonth),
    uniqueIndex("ai_insights_team_month_uniq")
      .on(table.periodMonth)
      .where(sql`${table.scope} = 'team_pulse'`),
    uniqueIndex("ai_insights_employee_month_uniq")
      .on(table.targetUserId, table.periodMonth)
      .where(sql`${table.scope} = 'employee_growth'`),
  ],
);

/* ------------------------------------------------------------------ */
/* Relations                                                          */
/* ------------------------------------------------------------------ */

export const usersRelations = relations(users, ({ one, many }) => ({
  manager: one(users, {
    fields: [users.managerId],
    references: [users.id],
    relationName: "userManager",
  }),
  directReports: many(users, { relationName: "userManager" }),
  employeeReviews: many(reviews, { relationName: "employeeReviews" }),
  givenReviews: many(reviews, { relationName: "managerReviews" }),
  aiInsights: many(aiInsights),
}));

export const reviewsRelations = relations(reviews, ({ one }) => ({
  employee: one(users, {
    fields: [reviews.employeeId],
    references: [users.id],
    relationName: "employeeReviews",
  }),
  manager: one(users, {
    fields: [reviews.managerId],
    references: [users.id],
    relationName: "managerReviews",
  }),
}));

export const aiInsightsRelations = relations(aiInsights, ({ one }) => ({
  targetUser: one(users, {
    fields: [aiInsights.targetUserId],
    references: [users.id],
  }),
}));

/* ------------------------------------------------------------------ */
/* Inferred types                                                     */
/* ------------------------------------------------------------------ */

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Review = typeof reviews.$inferSelect;
export type NewReview = typeof reviews.$inferInsert;
export type AiInsight = typeof aiInsights.$inferSelect;
export type NewAiInsight = typeof aiInsights.$inferInsert;

/** Public user DTO — never includes demoPasscode. */
export type PublicUser = Omit<User, "demoPasscode" | "managerId"> & {
  managerId: string | null;
};
