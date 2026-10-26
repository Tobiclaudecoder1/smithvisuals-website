import { pgTable, uuid, text, integer, boolean, jsonb, timestamp } from "drizzle-orm/pg-core";

/**
 * `mode` is a plain text column, deliberately without a CHECK constraint: the
 * three valid values (`knowledge` | `kompass` | `positions_check`) live in
 * `lib/quiz/types.ts` and nowhere else.
 */
export const quizzes = pgTable("quizzes", {
  id: uuid("id").primaryKey().defaultRandom(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  description: text("description"),
  intro: text("intro"),
  mode: text("mode").notNull().default("knowledge"),
  isPublished: boolean("is_published").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  resultIntro: text("result_intro"),
  resultBands: jsonb("result_bands").notNull().default([]),
});

export const quizQuestions = pgTable("quiz_questions", {
  id: uuid("id").primaryKey().defaultRandom(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  quizId: uuid("quiz_id").notNull().references(() => quizzes.id, { onDelete: "cascade" }),
  sortOrder: integer("sort_order").notNull().default(0),
  prompt: text("prompt").notNull(),
  explanation: text("explanation"),
  options: jsonb("options").notNull().default([]),
  /** Only 'positions_check' mode: reference stance for the thesis (agree/disagree/neutral). */
  referenceStance: text("reference_stance"),
});
