import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/* -------------------------------------------------------------------------- */
/* Better Auth Core Tables                                                    */
/* -------------------------------------------------------------------------- */

export const users = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  role: text("role").notNull().default("participant"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sessions = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
});

export const accounts = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const verifications = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

/* -------------------------------------------------------------------------- */
/* TRACES '27 Domain Tables                                                   */
/* -------------------------------------------------------------------------- */

export const colleges = pgTable("colleges", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  city: text("city"),
  state: text("state").default("Tamil Nadu"),
  collegeType: text("college_type"),
  code: text("code"),
  coordinatorUserId: text("coordinator_user_id").references(() => users.id, {
    onDelete: "set null",
  }),
  verified: boolean("verified").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const categories = pgTable("categories", {
  slug: text("slug").primaryKey(),
  name: text("name").notNull(),
  shortName: text("short_name").notNull(),
  colorToken: text("color_token").notNull(),
  tagline: text("tagline").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const venues = pgTable("venues", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  zone: text("zone"),
  locationDescription: text("location_description"),
  capacity: integer("capacity"),
  facilities: text("facilities"),
  notes: text("notes"),
});

export const events = pgTable("events", {
  slug: text("slug").primaryKey(),
  categorySlug: text("category_slug")
    .notNull()
    .references(() => categories.slug, { onDelete: "restrict" }),
  title: text("title").notNull(),
  tagline: text("tagline").notNull(),
  description: text("description").notNull(),
  club: text("club"),
  mode: text("mode").notNull(), // solo | team | both
  minTeamSize: integer("min_team_size").notNull().default(1),
  maxTeamSize: integer("max_team_size").notNull().default(1),
  day: integer("day").notNull(), // 1 | 2
  startIso: text("start_iso"),
  endIso: text("end_iso"),
  timeDisplay: text("time_display"),
  venueName: text("venue_name"),
  format: text("format"),
  duration: text("duration"),
  eligibility: text("eligibility"),
  objectives: text("objectives"),
  requiredMaterialsJson: jsonb("required_materials_json").$type<string[]>().default([]),
  disqualificationJson: jsonb("disqualification_json").$type<string[]>().default([]),
  rulesJson: jsonb("rules_json").$type<string[]>().notNull().default([]),
  judgingCriteriaJson: jsonb("judging_criteria_json").$type<string[]>().default([]),
  rulebookUrl: text("rulebook_url"),
  posterUrl: text("poster_url"),
  feeInr: integer("fee_inr").notNull().default(531),
  maxCapacity: integer("max_capacity"),
  registrationStatus: text("registration_status").notNull().default("registration_open"), // upcoming | registration_open | registration_closed | check_in_open | event_ongoing | completed | results_published
  eventStatus: text("event_status").notNull().default("upcoming"), // upcoming | registration_open | registration_closed | check_in_open | event_ongoing | completed | results_published
  isPublished: boolean("is_published").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const participants = pgTable(
  "participants",
  {
    id: serial("id").primaryKey(),
    participantCode: text("participant_code").notNull().unique(), // TRACES27-00001
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    fullName: text("full_name").notNull(),
    email: text("email").notNull(),
    phone: text("phone").notNull(),
    gender: text("gender"),
    collegeId: integer("college_id").references(() => colleges.id, { onDelete: "set null" }),
    collegeName: text("college_name").notNull(),
    collegeType: text("college_type"),
    city: text("city"),
    state: text("state"),
    department: text("department"),
    yearOfStudy: text("year_of_study"),
    profileImageUrl: text("profile_image_url"),
    collegeIdCardUrl: text("college_id_card_url"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("participants_code_idx").on(t.participantCode),
    uniqueIndex("participants_email_unique_idx").on(t.email),
    index("participants_college_idx").on(t.collegeName),
  ]
);

export const teams = pgTable(
  "teams",
  {
    id: serial("id").primaryKey(),
    teamCode: text("team_code").notNull().unique(),
    teamName: text("team_name").notNull(),
    eventSlug: text("event_slug")
      .notNull()
      .references(() => events.slug, { onDelete: "cascade" }),
    leaderParticipantId: integer("leader_participant_id")
      .notNull()
      .references(() => participants.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("teams_code_idx").on(t.teamCode)]
);

export const registrations = pgTable(
  "registrations",
  {
    id: serial("id").primaryKey(),
    regCode: text("reg_code").notNull().unique(),
    leaderParticipantId: integer("leader_participant_id")
      .notNull()
      .references(() => participants.id, { onDelete: "cascade" }),
    teamId: integer("team_id").references(() => teams.id, { onDelete: "set null" }),
    primaryEventSlug: text("primary_event_slug").references(() => events.slug, {
      onDelete: "set null",
    }),
    selectedEventSlugs: jsonb("selected_event_slugs").$type<string[]>().notNull().default([]),
    teamName: text("team_name"),
    status: text("status").notNull().default("pending"), // pending | paid | verified | rejected | cancelled
    totalFeeInr: integer("total_fee_inr").notNull().default(531),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("registrations_reg_code_idx").on(t.regCode),
    index("registrations_leader_idx").on(t.leaderParticipantId),
  ]
);

export const teamMembers = pgTable("team_members", {
  id: serial("id").primaryKey(),
  registrationId: integer("registration_id")
    .notNull()
    .references(() => registrations.id, { onDelete: "cascade" }),
  teamId: integer("team_id").references(() => teams.id, { onDelete: "cascade" }),
  participantId: integer("participant_id").references(() => participants.id, {
    onDelete: "set null",
  }),
  fullName: text("full_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  collegeName: text("college_name"),
  roleLabel: text("role_label").default("Member"),
});

export const payments = pgTable(
  "payments",
  {
    id: serial("id").primaryKey(),
    registrationId: integer("registration_id")
      .notNull()
      .references(() => registrations.id, { onDelete: "cascade" }),
    amountInr: integer("amount_inr").notNull().default(531),
    provider: text("provider").notNull().default("manual"), // razorpay | manual | google_form
    providerOrderId: text("provider_order_id"),
    providerPaymentId: text("provider_payment_id"),
    utrReference: text("utr_reference"),
    receiptBlobUrl: text("receipt_blob_url"),
    status: text("status").notNull().default("pending"), // pending | verified | failed | refunded
    verifiedByUserId: text("verified_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("payments_reg_idx").on(t.registrationId)]
);

export const qrPasses = pgTable(
  "qr_passes",
  {
    id: serial("id").primaryKey(),
    passCode: text("pass_code").notNull().unique(),
    participantId: integer("participant_id").references(() => participants.id, {
      onDelete: "cascade",
    }),
    registrationId: integer("registration_id")
      .notNull()
      .references(() => registrations.id, { onDelete: "cascade" }),
    signedPayload: text("signed_payload").notNull(),
    status: text("status").notNull().default("active"), // active | revoked
    issuedAt: timestamp("issued_at", { withTimezone: true }).notNull().defaultNow(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
  },
  (t) => [uniqueIndex("qr_passes_code_idx").on(t.passCode)]
);

export const attendance = pgTable(
  "attendance",
  {
    id: serial("id").primaryKey(),
    qrPassId: integer("qr_pass_id")
      .notNull()
      .references(() => qrPasses.id, { onDelete: "cascade" }),
    participantId: integer("participant_id").references(() => participants.id, {
      onDelete: "cascade",
    }),
    eventSlug: text("event_slug").references(() => events.slug, { onDelete: "set null" }),
    checkType: text("check_type").notNull(), // campus_gate | event_reporting | proshow_gate
    checkInMethod: text("check_in_method").notNull().default("qr"), // qr | manual
    status: text("status").notNull().default("present"), // present | corrected | revoked
    scannedByUserId: text("scanned_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    scannedAt: timestamp("scanned_at", { withTimezone: true }).notNull().defaultNow(),
    notes: text("notes"),
  },
  (t) => [
    index("attendance_pass_event_idx").on(t.qrPassId, t.eventSlug),
    index("attendance_participant_idx").on(t.participantId),
  ]
);

export const schedules = pgTable("schedules", {
  id: text("id").primaryKey(),
  day: integer("day").notNull(),
  startIso: text("start_iso").notNull(),
  endIso: text("end_iso").notNull(),
  timeDisplay: text("time_display").notNull(),
  title: text("title").notNull(),
  club: text("club"),
  categorySlug: text("category_slug"),
  venueName: text("venue_name"),
  eventSlug: text("event_slug").references(() => events.slug, { onDelete: "set null" }),
  highlight: boolean("highlight").notNull().default(false),
  statusOverride: text("status_override"), // delayed | cancelled | null
});

export const announcements = pgTable("announcements", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  severity: text("severity").notNull().default("info"),
  targetAudience: text("target_audience").notNull().default("all"), // all | college | event | coordinators
  targetFilter: text("target_filter"),
  published: boolean("published").notNull().default(false),
  publishedAt: timestamp("published_at", { withTimezone: true }),
});

export const sponsors = pgTable("sponsors", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  tier: text("tier").notNull(),
  logoUrl: text("logo_url").notNull(),
  websiteUrl: text("website_url"),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const gallery = pgTable("gallery", {
  id: text("id").primaryKey(),
  src: text("src").notNull(),
  alt: text("alt").notNull(),
  caption: text("caption"),
  year: text("year"),
  category: text("category"),
  mediaType: text("media_type").notNull().default("image"),
  width: integer("width").notNull(),
  height: integer("height").notNull(),
});

export const faqs = pgTable("faqs", {
  id: text("id").primaryKey(),
  category: text("category").notNull(),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const results = pgTable("results", {
  id: serial("id").primaryKey(),
  eventSlug: text("event_slug")
    .notNull()
    .references(() => events.slug, { onDelete: "cascade" }),
  participantId: integer("participant_id").references(() => participants.id, {
    onDelete: "set null",
  }),
  teamId: integer("team_id").references(() => teams.id, { onDelete: "set null" }),
  position: integer("position").notNull(),
  awardCategory: text("award_category").notNull().default("Winner"), // Winner | Runner-up | Second Runner-up | Special Mention | Participation
  participantOrTeam: text("participant_or_team").notNull(),
  college: text("college"),
  score: integer("score"),
  points: integer("points").notNull().default(0),
  judgeRemarks: text("judge_remarks"),
  published: boolean("published").notNull().default(false),
  publishedAt: timestamp("published_at", { withTimezone: true }),
});

export const adminRoles = pgTable("admin_roles", {
  id: serial("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  role: text("role").notNull(), // super_admin | festival_admin | event_coordinator | registration_desk | college_coordinator
  assignedClub: text("assigned_club"),
  assignedEventSlug: text("assigned_event_slug").references(() => events.slug, {
    onDelete: "set null",
  }),
  assignedCollegeName: text("assigned_college_name"),
  grantedAt: timestamp("granted_at", { withTimezone: true }).notNull().defaultNow(),
});

export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  recipientEmail: text("recipient_email").notNull(),
  recipientParticipantId: integer("recipient_participant_id").references(() => participants.id, {
    onDelete: "cascade",
  }),
  channel: text("channel").notNull().default("dashboard"), // email | dashboard | whatsapp
  type: text("type").notNull().default("announcement"),
  title: text("title").notNull().default("TRACES 2027 Update"),
  message: text("message").notNull().default(""),
  subject: text("subject").notNull(),
  readStatus: boolean("read_status").notNull().default(false),
  payloadJson: jsonb("payload_json").$type<Record<string, unknown>>().default({}),
  status: text("status").notNull().default("queued"), // queued | sent | failed
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    affectedEntity: text("affected_entity").notNull(),
    affectedRecordId: text("affected_record_id").notNull(),
    detailsJson: jsonb("details_json").$type<Record<string, unknown>>().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("audit_logs_entity_idx").on(t.affectedEntity, t.affectedRecordId)]
);

export const festivalSettings = pgTable("festival_settings", {
  key: text("key").primaryKey(),
  transitionBufferMinutes: integer("transition_buffer_minutes").notNull().default(15),
  scoringEnabled: boolean("scoring_enabled").notNull().default(false),
  pointsFirst: integer("points_first").notNull().default(10),
  pointsSecond: integer("points_second").notNull().default(7),
  pointsThird: integer("points_third").notNull().default(5),
  updatedByUserId: text("updated_by_user_id").references(() => users.id, {
    onDelete: "set null",
  }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
