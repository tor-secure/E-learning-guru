import { relations } from "drizzle-orm";
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
  index,
} from "drizzle-orm/pg-core";

export const learningCourses = pgTable(
  "learning_courses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: varchar("slug", { length: 80 }).notNull(),
    title: varchar("title", { length: 240 }).notNull(),
    description: text("description").notNull(),
    disclaimer: text("disclaimer").notNull(),
    instructor: varchar("instructor", { length: 160 }).notNull(),
    difficulty: varchar("difficulty", { length: 40 }).notNull(),
    passPercent: integer("pass_percent").notNull().default(80),
    examQuestionCount: integer("exam_question_count").notNull().default(60),
    examPassPercent: integer("exam_pass_percent").notNull().default(80),
    estimatedMinutes: integer("estimated_minutes").notNull(),
    contentVersion: varchar("content_version", { length: 40 }).notNull(),
    lastReviewedOn: varchar("last_reviewed_on", { length: 20 }).notNull(),
    published: boolean("published").notNull().default(true),
    status: varchar("status", { length: 20 }).notNull().default("published"),
    thumbnailUrl: text("thumbnail_url"),
    category: varchar("category", { length: 80 }).notNull().default(""),
    outcomes: jsonb("outcomes").$type<string[]>().notNull().default([]),
    prerequisites: text("prerequisites").notNull().default(""),
    displayOrder: integer("display_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("learning_courses_slug_unique").on(table.slug)],
);

export const learningModules = pgTable(
  "learning_modules",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    courseId: uuid("course_id")
      .notNull()
      .references(() => learningCourses.id, { onDelete: "cascade" }),
    moduleNumber: integer("module_number").notNull(),
    slug: varchar("slug", { length: 120 }).notNull(),
    title: varchar("title", { length: 240 }).notNull(),
    summary: text("summary").notNull(),
    learningObjectives: jsonb("learning_objectives").$type<string[]>().notNull(),
    estimatedMinutes: integer("estimated_minutes").notNull(),
    videoUrl: text("video_url"),
    videoProvider: varchar("video_provider", { length: 24 }).notNull().default("placeholder"),
    videoScript: text("video_script").notNull(),
    lessonContent: text("lesson_content").notNull(),
    keyConcepts: jsonb("key_concepts").$type<string[]>().notNull(),
    practicalExample: text("practical_example").notNull(),
    caseStudy: text("case_study").notNull(),
    keyTakeaways: jsonb("key_takeaways").$type<string[]>().notNull(),
    /** Fixed curriculum sections 1–2, 9–11, 13, 15 (see MODULE_SECTION_DEFS). */
    prerequisites: text("prerequisites").notNull().default(""),
    glossary: text("glossary").notNull().default(""),
    cybersecurityAngle: text("cybersecurity_angle").notNull().default(""),
    dosAndDonts: text("dos_and_donts").notNull().default(""),
    practicalChecklist: jsonb("practical_checklist").$type<string[]>().notNull().default([]),
    organisationAction: text("organisation_action").notNull().default(""),
    moduleSummary: text("module_summary").notNull().default(""),
    sectionTitles: jsonb("section_titles")
      .$type<Record<string, string>>()
      .notNull()
      .default({}),
    status: varchar("status", { length: 20 }).notNull().default("published"),
    sortOrder: integer("sort_order").notNull(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("learning_modules_course_number_unique").on(table.courseId, table.moduleNumber),
    uniqueIndex("learning_modules_course_slug_unique").on(table.courseId, table.slug),
    index("learning_modules_course_idx").on(table.courseId),
  ],
);

export const learningQuestions = pgTable(
  "learning_questions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    courseId: uuid("course_id")
      .notNull()
      .references(() => learningCourses.id, { onDelete: "cascade" }),
    questionKey: varchar("question_key", { length: 40 }).notNull(),
    moduleId: uuid("module_id")
      .notNull()
      .references(() => learningModules.id, { onDelete: "cascade" }),
    bank: varchar("bank", { length: 16 }).notNull(),
    questionType: varchar("question_type", { length: 16 }).notNull(),
    prompt: text("prompt").notNull(),
    explanation: text("explanation").notNull(),
    points: integer("points").notNull().default(1),
    difficulty: varchar("difficulty", { length: 24 }).notNull(),
    sortOrder: integer("sort_order").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("learning_questions_course_key_unique").on(table.courseId, table.questionKey),
    index("learning_questions_module_bank_idx").on(table.moduleId, table.bank),
    index("learning_questions_course_bank_idx").on(table.courseId, table.bank),
  ],
);

export const learningQuestionOptions = pgTable(
  "learning_question_options",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    questionId: uuid("question_id")
      .notNull()
      .references(() => learningQuestions.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    isCorrect: boolean("is_correct").notNull().default(false),
    sortOrder: integer("sort_order").notNull(),
  },
  (table) => [index("learning_question_options_question_idx").on(table.questionId)],
);

export const learningLearners = pgTable(
  "learning_learners",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clerkUserId: varchar("clerk_user_id", { length: 128 }).notNull(),
    email: varchar("email", { length: 255 }).notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    roleName: varchar("role_name", { length: 40 }).notNull().default("Member"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("learning_learners_clerk_user_unique").on(table.clerkUserId)],
);

export const learningEnrollments = pgTable(
  "learning_enrollments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    learnerId: uuid("learner_id")
      .notNull()
      .references(() => learningLearners.id, { onDelete: "cascade" }),
    courseId: uuid("course_id")
      .notNull()
      .references(() => learningCourses.id, { onDelete: "cascade" }),
    startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
    lastAccessedAt: timestamp("last_accessed_at", { withTimezone: true }).defaultNow().notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("learning_enrollments_learner_course_unique").on(table.learnerId, table.courseId),
    index("learning_enrollments_learner_idx").on(table.learnerId),
  ],
);

export const learningLessonCompletions = pgTable(
  "learning_lesson_completions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    enrollmentId: uuid("enrollment_id")
      .notNull()
      .references(() => learningEnrollments.id, { onDelete: "cascade" }),
    moduleId: uuid("module_id")
      .notNull()
      .references(() => learningModules.id, { onDelete: "cascade" }),
    completedAt: timestamp("completed_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("learning_lesson_completions_enrollment_module_unique").on(table.enrollmentId, table.moduleId),
  ],
);

export const learningQuizAttempts = pgTable(
  "learning_quiz_attempts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    enrollmentId: uuid("enrollment_id")
      .notNull()
      .references(() => learningEnrollments.id, { onDelete: "cascade" }),
    learnerId: uuid("learner_id")
      .notNull()
      .references(() => learningLearners.id, { onDelete: "cascade" }),
    moduleId: uuid("module_id")
      .notNull()
      .references(() => learningModules.id, { onDelete: "cascade" }),
    attemptNumber: integer("attempt_number").notNull(),
    questionIds: jsonb("question_ids").$type<string[]>().notNull(),
    startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    scorePoints: integer("score_points"),
    maxPoints: integer("max_points"),
    percentage: integer("percentage"),
    passed: boolean("passed"),
  },
  (table) => [
    uniqueIndex("learning_quiz_attempts_enrollment_module_number_unique").on(
      table.enrollmentId,
      table.moduleId,
      table.attemptNumber,
    ),
    index("learning_quiz_attempts_enrollment_idx").on(table.enrollmentId),
  ],
);

export const learningQuizAnswers = pgTable(
  "learning_quiz_answers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    attemptId: uuid("attempt_id")
      .notNull()
      .references(() => learningQuizAttempts.id, { onDelete: "cascade" }),
    questionId: uuid("question_id")
      .notNull()
      .references(() => learningQuestions.id, { onDelete: "cascade" }),
    selectedOptionIds: jsonb("selected_option_ids").$type<string[]>().notNull(),
    correct: boolean("correct").notNull(),
    pointsAwarded: integer("points_awarded").notNull(),
  },
  (table) => [uniqueIndex("learning_quiz_answers_attempt_question_unique").on(table.attemptId, table.questionId)],
);

export const learningExamAttempts = pgTable(
  "learning_exam_attempts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    enrollmentId: uuid("enrollment_id")
      .notNull()
      .references(() => learningEnrollments.id, { onDelete: "cascade" }),
    learnerId: uuid("learner_id")
      .notNull()
      .references(() => learningLearners.id, { onDelete: "cascade" }),
    courseId: uuid("course_id")
      .notNull()
      .references(() => learningCourses.id, { onDelete: "cascade" }),
    attemptNumber: integer("attempt_number").notNull(),
    questionIds: jsonb("question_ids").$type<string[]>().notNull(),
    moduleNumbers: jsonb("module_numbers").$type<number[]>().notNull(),
    startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    scorePoints: integer("score_points"),
    maxPoints: integer("max_points"),
    percentage: integer("percentage"),
    passed: boolean("passed"),
  },
  (table) => [
    uniqueIndex("learning_exam_attempts_enrollment_number_unique").on(table.enrollmentId, table.attemptNumber),
    index("learning_exam_attempts_learner_idx").on(table.learnerId),
  ],
);

export const learningExamAnswers = pgTable(
  "learning_exam_answers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    attemptId: uuid("attempt_id")
      .notNull()
      .references(() => learningExamAttempts.id, { onDelete: "cascade" }),
    questionId: uuid("question_id")
      .notNull()
      .references(() => learningQuestions.id, { onDelete: "cascade" }),
    selectedOptionIds: jsonb("selected_option_ids").$type<string[]>().notNull(),
    correct: boolean("correct").notNull(),
    pointsAwarded: integer("points_awarded").notNull(),
  },
  (table) => [uniqueIndex("learning_exam_answers_attempt_question_unique").on(table.attemptId, table.questionId)],
);

export const learningCertificates = pgTable(
  "learning_certificates",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    enrollmentId: uuid("enrollment_id")
      .notNull()
      .references(() => learningEnrollments.id, { onDelete: "cascade" }),
    learnerId: uuid("learner_id")
      .notNull()
      .references(() => learningLearners.id, { onDelete: "cascade" }),
    courseId: uuid("course_id")
      .notNull()
      .references(() => learningCourses.id, { onDelete: "cascade" }),
    /** Null when an admin issues the certificate without a final-exam attempt. */
    examAttemptId: uuid("exam_attempt_id").references(() => learningExamAttempts.id, {
      onDelete: "set null",
    }),
    certificateCode: varchar("certificate_code", { length: 40 }).notNull(),
    learnerName: varchar("learner_name", { length: 255 }).notNull(),
    courseTitle: varchar("course_title", { length: 240 }).notNull(),
    scorePercent: integer("score_percent").notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }).notNull(),
    issuedAt: timestamp("issued_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("learning_certificates_code_unique").on(table.certificateCode),
    uniqueIndex("learning_certificates_enrollment_unique").on(table.enrollmentId),
  ],
);

/** E-learning admin panel accounts (password is scrypt-hashed). */
export const learningAdmins = pgTable(
  "learning_admins",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    username: varchar("username", { length: 80 }).notNull(),
    passwordHash: text("password_hash").notNull(),
    active: boolean("active").notNull().default(true),
    /** SHA-256 hex of one-time password-reset token; null when unused. */
    passwordResetTokenHash: text("password_reset_token_hash"),
    passwordResetExpiresAt: timestamp("password_reset_expires_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("learning_admins_username_unique").on(table.username)],
);

/** Super Admin grants for Better Auth users. Not the legacy learning_admins passwords. */
export const appAdminGrants = pgTable(
  "app_admin_grants",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    authUserId: text("auth_user_id").notNull(),
    role: varchar("role", { length: 32 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("app_admin_grants_user_role_unique").on(table.authUserId, table.role)],
);

export const adminAuditLog = pgTable(
  "admin_audit_log",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    actorId: text("actor_id").notNull(),
    action: varchar("action", { length: 80 }).notNull(),
    entityType: varchar("entity_type", { length: 40 }).notNull(),
    entityId: text("entity_id").notNull(),
    courseId: uuid("course_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("admin_audit_log_created_idx").on(table.createdAt)],
);

/** Promo codes: vouchers (CGLV-…) and coupons (CGLC-…). */
export const learningPromoCodes = pgTable(
  "learning_promo_codes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    kind: varchar("kind", { length: 16 }).notNull(),
    code: varchar("code", { length: 40 }).notNull(),
    label: varchar("label", { length: 160 }).notNull().default(""),
    /** 100 = full voucher / free access; coupons typically 5–90. */
    discountPercent: integer("discount_percent").notNull().default(100),
    maxRedemptions: integer("max_redemptions"),
    redemptionCount: integer("redemption_count").notNull().default(0),
    active: boolean("active").notNull().default(true),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    note: text("note"),
    createdBy: varchar("created_by", { length: 80 }).notNull().default("admin"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("learning_promo_codes_code_unique").on(table.code),
    index("learning_promo_codes_kind_idx").on(table.kind),
  ],
);

export const learningEvents = pgTable(
  "learning_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    learnerId: uuid("learner_id")
      .notNull()
      .references(() => learningLearners.id, { onDelete: "cascade" }),
    courseId: uuid("course_id")
      .notNull()
      .references(() => learningCourses.id, { onDelete: "cascade" }),
    action: varchar("action", { length: 64 }).notNull(),
    resourceId: uuid("resource_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("learning_events_learner_created_idx").on(table.learnerId, table.createdAt),
    index("learning_events_learner_action_idx").on(table.learnerId, table.courseId, table.action),
  ],
);

/**
 * Accounts for this app. Separate from learning_learners (Clerk ids).
 * Not linked until an explicit account-mapping step.
 */
export const appUsers = pgTable(
  "app_users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: varchar("email", { length: 255 }).notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    passwordHash: text("password_hash"),
    googleSub: varchar("google_sub", { length: 255 }),
    phone: varchar("phone", { length: 32 }),
    organization: varchar("organization", { length: 255 }),
    jobTitle: varchar("job_title", { length: 255 }),
    city: varchar("city", { length: 255 }),
    passwordResetTokenHash: text("password_reset_token_hash"),
    passwordResetExpiresAt: timestamp("password_reset_expires_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("app_users_email_unique").on(table.email),
    uniqueIndex("app_users_google_sub_unique").on(table.googleSub),
  ],
);

export const appSessions = pgTable(
  "app_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => appUsers.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("app_sessions_token_hash_unique").on(table.tokenHash),
    index("app_sessions_user_idx").on(table.userId),
  ],
);

export const learningCoursesRelations = relations(learningCourses, ({ many }) => ({
  modules: many(learningModules),
  questions: many(learningQuestions),
  enrollments: many(learningEnrollments),
  events: many(learningEvents),
  examAttempts: many(learningExamAttempts),
  certificates: many(learningCertificates),
}));

export const learningModulesRelations = relations(learningModules, ({ one, many }) => ({
  course: one(learningCourses, { fields: [learningModules.courseId], references: [learningCourses.id] }),
  questions: many(learningQuestions),
  lessonCompletions: many(learningLessonCompletions),
  quizAttempts: many(learningQuizAttempts),
}));

export const learningQuestionsRelations = relations(learningQuestions, ({ one, many }) => ({
  course: one(learningCourses, { fields: [learningQuestions.courseId], references: [learningCourses.id] }),
  module: one(learningModules, { fields: [learningQuestions.moduleId], references: [learningModules.id] }),
  options: many(learningQuestionOptions),
  quizAnswers: many(learningQuizAnswers),
  examAnswers: many(learningExamAnswers),
}));

export const learningQuestionOptionsRelations = relations(learningQuestionOptions, ({ one }) => ({
  question: one(learningQuestions, {
    fields: [learningQuestionOptions.questionId],
    references: [learningQuestions.id],
  }),
}));

export const learningLearnersRelations = relations(learningLearners, ({ many }) => ({
  enrollments: many(learningEnrollments),
  events: many(learningEvents),
  quizAttempts: many(learningQuizAttempts),
  examAttempts: many(learningExamAttempts),
  certificates: many(learningCertificates),
}));

export const learningEnrollmentsRelations = relations(learningEnrollments, ({ one, many }) => ({
  learner: one(learningLearners, {
    fields: [learningEnrollments.learnerId],
    references: [learningLearners.id],
  }),
  course: one(learningCourses, {
    fields: [learningEnrollments.courseId],
    references: [learningCourses.id],
  }),
  lessonCompletions: many(learningLessonCompletions),
  quizAttempts: many(learningQuizAttempts),
  examAttempts: many(learningExamAttempts),
  certificate: many(learningCertificates),
}));

export const learningLessonCompletionsRelations = relations(learningLessonCompletions, ({ one }) => ({
  enrollment: one(learningEnrollments, {
    fields: [learningLessonCompletions.enrollmentId],
    references: [learningEnrollments.id],
  }),
  module: one(learningModules, {
    fields: [learningLessonCompletions.moduleId],
    references: [learningModules.id],
  }),
}));

export const learningQuizAttemptsRelations = relations(learningQuizAttempts, ({ one, many }) => ({
  enrollment: one(learningEnrollments, {
    fields: [learningQuizAttempts.enrollmentId],
    references: [learningEnrollments.id],
  }),
  learner: one(learningLearners, {
    fields: [learningQuizAttempts.learnerId],
    references: [learningLearners.id],
  }),
  module: one(learningModules, {
    fields: [learningQuizAttempts.moduleId],
    references: [learningModules.id],
  }),
  answers: many(learningQuizAnswers),
}));

export const learningQuizAnswersRelations = relations(learningQuizAnswers, ({ one }) => ({
  attempt: one(learningQuizAttempts, {
    fields: [learningQuizAnswers.attemptId],
    references: [learningQuizAttempts.id],
  }),
  question: one(learningQuestions, {
    fields: [learningQuizAnswers.questionId],
    references: [learningQuestions.id],
  }),
}));

export const learningExamAttemptsRelations = relations(learningExamAttempts, ({ one, many }) => ({
  enrollment: one(learningEnrollments, {
    fields: [learningExamAttempts.enrollmentId],
    references: [learningEnrollments.id],
  }),
  learner: one(learningLearners, {
    fields: [learningExamAttempts.learnerId],
    references: [learningLearners.id],
  }),
  course: one(learningCourses, {
    fields: [learningExamAttempts.courseId],
    references: [learningCourses.id],
  }),
  answers: many(learningExamAnswers),
  certificates: many(learningCertificates),
}));

export const learningExamAnswersRelations = relations(learningExamAnswers, ({ one }) => ({
  attempt: one(learningExamAttempts, {
    fields: [learningExamAnswers.attemptId],
    references: [learningExamAttempts.id],
  }),
  question: one(learningQuestions, {
    fields: [learningExamAnswers.questionId],
    references: [learningQuestions.id],
  }),
}));

export const learningCertificatesRelations = relations(learningCertificates, ({ one }) => ({
  enrollment: one(learningEnrollments, {
    fields: [learningCertificates.enrollmentId],
    references: [learningEnrollments.id],
  }),
  learner: one(learningLearners, {
    fields: [learningCertificates.learnerId],
    references: [learningLearners.id],
  }),
  course: one(learningCourses, {
    fields: [learningCertificates.courseId],
    references: [learningCourses.id],
  }),
  examAttempt: one(learningExamAttempts, {
    fields: [learningCertificates.examAttemptId],
    references: [learningExamAttempts.id],
  }),
}));

export const learningEventsRelations = relations(learningEvents, ({ one }) => ({
  learner: one(learningLearners, { fields: [learningEvents.learnerId], references: [learningLearners.id] }),
  course: one(learningCourses, { fields: [learningEvents.courseId], references: [learningCourses.id] }),
}));

export const appUsersRelations = relations(appUsers, ({ many }) => ({
  sessions: many(appSessions),
}));

export const appSessionsRelations = relations(appSessions, ({ one }) => ({
  user: one(appUsers, { fields: [appSessions.userId], references: [appUsers.id] }),
}));
