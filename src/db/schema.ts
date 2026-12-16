import {
  boolean,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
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
  twoFactorEnabled: boolean("two_factor_enabled").notNull().default(false),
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

export const twoFactor = pgTable(
  "two_factor",
  {
    id: text("id").primaryKey(),
    secret: text("secret").notNull(),
    backupCodes: text("backup_codes").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    verified: boolean("verified").default(false),
    failedVerificationCount: integer("failed_verification_count").default(0),
    lockedUntil: timestamp("locked_until", { withTimezone: true }),
  },
  (t) => [index("two_factor_user_idx").on(t.userId)]
);

/* -------------------------------------------------------------------------- */
/* TRACES’27 Domain Tables                                                   */
/* -------------------------------------------------------------------------- */

export const colleges = pgTable("colleges", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  canonicalName: text("canonical_name").unique(),
  city: text("city"),
  state: text("state").default("Tamil Nadu"),
  collegeType: text("college_type"),
  code: text("code"),
  logoUrl: text("logo_url"),
  status: text("status").notNull().default("approved"), // approved | pending
  active: boolean("active").notNull().default(true),
  coordinatorUserId: text("coordinator_user_id").references(() => users.id, {
    onDelete: "set null",
  }),
  verified: boolean("verified").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const collegeAliases = pgTable("college_aliases", {
  id: serial("id").primaryKey(),
  collegeId: integer("college_id")
    .notNull()
    .references(() => colleges.id, { onDelete: "cascade" }),
  alias: text("alias").notNull().unique(),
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
  slug: text("slug").unique(),
  zone: text("zone"),
  description: text("description"),
  locationNote: text("location_note"),
  locationDescription: text("location_description"),
  photoUrl: text("photo_url"),
  mapX: doublePrecision("map_x"),
  mapY: doublePrecision("map_y"),
  capacity: integer("capacity"),
  facilities: text("facilities"),
  notes: text("notes"),
});

export const events = pgTable("events", {
  id: uuid("id").defaultRandom().unique(),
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
  startsAt: timestamp("starts_at", { withTimezone: true }),
  endsAt: timestamp("ends_at", { withTimezone: true }),
  timeDisplay: text("time_display"),
  venueId: integer("venue_id").references(() => venues.id, { onDelete: "set null" }),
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
  prizeFirst: integer("prize_first"),
  prizeSecond: integer("prize_second"),
  prizeThird: integer("prize_third"),
  prizeNotes: text("prize_notes"),
  registrationClosesAt: timestamp("registration_closes_at", { withTimezone: true }),
  maxCapacity: integer("max_capacity"),
  maxParticipants: integer("max_participants"),
  registrationOpen: boolean("registration_open").notNull().default(true),
  coordinatorName: text("coordinator_name"),
  coordinatorContact: text("coordinator_contact"),
  registrationStatus: text("registration_status").notNull().default("registration_open"), // upcoming | registration_open | registration_closed | check_in_open | event_ongoing | completed | results_published
  eventStatus: text("event_status").notNull().default("upcoming"), // upcoming | registration_open | registration_closed | check_in_open | event_ongoing | completed | results_published
  isPublished: boolean("is_published").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const participants = pgTable(
  "participants",
  {
    id: serial("id").primaryKey(),
    publicId: text("public_id").unique(), // legacy TRACESTONE_27_XXXXXXXX or TB/TG/TU####
    registrationId: text("registration_id").unique(), // ^T[BGU][0-9]{4}$ for new registrations
    tracesId: text("traces_id").unique(), // TR27-XXXXXX issued & locked by DB trigger
    participantCode: text("participant_code").notNull().unique(), // legacy TRACES27-XXXXX or compat
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    fullName: text("full_name").notNull(),
    dob: date("dob", { mode: "string" }), // L4: Date of Birth verification
    email: text("email"), // Optional in P2+ (L4 / P1)
    phone: text("phone").notNull(),
    gender: text("gender"),
    collegeId: integer("college_id").references(() => colleges.id, { onDelete: "set null" }),
    collegeName: text("college_name").notNull(),
    collegeType: text("college_type"),
    city: text("city"),
    state: text("state"),
    department: text("department"),
    yearOfStudy: text("year_of_study"),
    registerNumber: text("register_number"),
    photoPath: text("photo_path"),
    isActive: boolean("is_active").notNull().default(true),
    deactivatedAt: timestamp("deactivated_at", { withTimezone: true }),
    deactivationReason: text("deactivation_reason"),
    verificationStatus: text("verification_status").notNull().default("unverified"), // unverified | verified
    entitlement: text("entitlement").notNull().default("tiered"), // tiered | all_events (L2 grandfathering)
    source: text("source").notNull().default("web"), // web | legacy_import
    consentVersion: text("consent_version"),
    consentAt: timestamp("consent_at", { withTimezone: true }),
    profileImageUrl: text("profile_image_url"),
    collegeIdCardUrl: text("college_id_card_url"),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("participants_public_id_idx").on(t.publicId),
    uniqueIndex("participants_code_idx").on(t.participantCode),
    index("participants_email_idx").on(t.email),
    index("participants_phone_dob_idx").on(t.phone, t.dob),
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

export const eventRegistrations = pgTable(
  "event_registrations",
  {
    id: serial("id").primaryKey(),
    registrationId: integer("registration_id").references(() => registrations.id, {
      onDelete: "set null",
    }),
    participantId: integer("participant_id")
      .notNull()
      .references(() => participants.id, { onDelete: "cascade" }),
    eventId: uuid("event_id").references(() => events.id, { onDelete: "cascade" }),
    eventSlug: text("event_slug")
      .notNull()
      .references(() => events.slug, { onDelete: "cascade" }),
    teamId: integer("team_id").references(() => teams.id, { onDelete: "set null" }),
    participationMode: text("participation_mode").notNull().default("solo"), // individual | group | solo | team
    status: text("status").notNull().default("registered"), // registered | checked_in | participated | completed | absent | disqualified
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("event_registrations_participant_event_uidx").on(t.participantId, t.eventSlug),
    uniqueIndex("event_registrations_participant_event_id_uidx").on(t.participantId, t.eventId),
    index("event_registrations_event_idx").on(t.eventSlug),
  ]
);

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    amountPaise: integer("amount_paise").notNull(),
    currency: text("currency").notNull().default("INR"),
    gateway: text("gateway").notNull().default("razorpay"),
    gatewayOrderId: text("gateway_order_id").unique(),
    idempotencyKey: text("idempotency_key").unique(),
    status: text("status").notNull().default("created"), // created | paid | failed | expired | refunded
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    draftPayload: jsonb("draft_payload").$type<Record<string, unknown>>().notNull().default({}),
    participantId: integer("participant_id").references(() => participants.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("orders_gateway_order_uidx").on(t.gatewayOrderId),
    index("orders_status_expires_idx").on(t.status, t.expiresAt),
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
    orderId: uuid("order_id").references(() => orders.id, { onDelete: "set null" }),
    amountInr: integer("amount_inr").notNull().default(531),
    amountPaise: integer("amount_paise").notNull().default(53100),
    currency: text("currency").notNull().default("INR"),
    provider: text("provider").notNull().default("manual"), // razorpay | manual | google_form
    providerOrderId: text("provider_order_id"),
    providerPaymentId: text("provider_payment_id"),
    gatewayPaymentId: text("gateway_payment_id").unique(),
    gatewayEventId: text("gateway_event_id").unique(),
    utrReference: text("utr_reference"),
    receiptBlobUrl: text("receipt_blob_url"),
    status: text("status").notNull().default("pending"), // pending | verified | paid | failed | refunded
    verifiedByUserId: text("verified_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("payments_reg_idx").on(t.registrationId),
    uniqueIndex("payments_gateway_payment_uidx").on(t.gatewayPaymentId),
    uniqueIndex("payments_gateway_event_uidx").on(t.gatewayEventId),
  ]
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
  collegeId: integer("college_id").references(() => colleges.id, { onDelete: "set null" }),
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

export const pointsConfig = pgTable("points_config", {
  position: integer("position").primaryKey(),
  label: text("label").notNull(),
  points: integer("points").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const pointsLedger = pgTable(
  "points_ledger",
  {
    id: serial("id").primaryKey(),
    resultId: integer("result_id").references(() => results.id, { onDelete: "restrict" }),
    collegeId: integer("college_id")
      .notNull()
      .references(() => colleges.id, { onDelete: "restrict" }),
    eventSlug: text("event_slug")
      .notNull()
      .references(() => events.slug, { onDelete: "restrict" }),
    pointsDelta: integer("points_delta").notNull(),
    reason: text("reason").notNull(),
    reversesLedgerId: integer("reverses_ledger_id"),
    awardedByUserId: text("awarded_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("points_ledger_college_idx").on(t.collegeId, t.eventSlug)]
);

export const teamProfiles = pgTable(
  "team_profiles",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    designation: text("designation").notNull(),
    department: text("department"),
    photoUrl: text("photo_url"),
    displayOrder: integer("display_order").notNull().default(0),
    section: text("section").notNull().default("student"), // student | staff | hospitality
    isPublic: boolean("is_public").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("team_profiles_section_order_idx").on(t.section, t.displayOrder)]
);

export const adminUsers = pgTable(
  "admin_users",
  {
    userId: text("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    email: text("email").notNull().unique(),
    role: text("role").notNull(), // super_admin | coordinator | registration_staff | judge
    assignedCategorySlug: text("assigned_category_slug").references(() => categories.slug, {
      onDelete: "set null",
    }),
    assignedEventSlug: text("assigned_event_slug").references(() => events.slug, {
      onDelete: "set null",
    }),
    active: boolean("active").notNull().default(true),
    isActive: boolean("is_active").notNull().default(true),
    mfaEnforced: boolean("mfa_enforced").notNull().default(true),
    grantedByUserId: text("granted_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("admin_users_role_active_idx").on(t.role, t.active)]
);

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
  title: text("title").notNull().default("TRACES’27 Update"),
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

export const auditLog = pgTable(
  "audit_log",
  {
    id: serial("id").primaryKey(),
    actorUserId: text("actor_user_id").references(() => users.id, { onDelete: "set null" }),
    actorEmail: text("actor_email"),
    action: text("action").notNull(),
    entity: text("entity").notNull(),
    entityId: text("entity_id"),
    beforeJson: jsonb("before_json").$type<Record<string, unknown> | null>(),
    afterJson: jsonb("after_json").$type<Record<string, unknown> | null>(),
    ipHash: text("ip_hash"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("audit_log_entity_created_idx").on(t.entity, t.createdAt)]
);

export const consentLog = pgTable(
  "consent_log",
  {
    id: serial("id").primaryKey(),
    participantId: integer("participant_id")
      .notNull()
      .references(() => participants.id, { onDelete: "cascade" }),
    consentVersion: text("consent_version").notNull(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }).notNull().defaultNow(),
    ipHash: text("ip_hash"),
  },
  (t) => [index("consent_log_participant_idx").on(t.participantId)]
);

export const lookupAttempts = pgTable(
  "lookup_attempts",
  {
    id: serial("id").primaryKey(),
    publicId: text("public_id").notNull(),
    ipHash: text("ip_hash").notNull(),
    success: boolean("success").notNull(),
    attemptedAt: timestamp("attempted_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("lookup_attempts_id_time_idx").on(t.publicId, t.attemptedAt)]
);

export const rateLimitBuckets = pgTable("rate_limit_buckets", {
  bucketKey: text("bucket_key").primaryKey(),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull().defaultNow(),
  hitCount: integer("hit_count").notNull().default(1),
  lockedUntil: timestamp("locked_until", { withTimezone: true }),
});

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

export interface SnapshotRankEntry {
  collegeKey: string;
  collegeName: string;
  rank: number;
  totalPoints: number;
}

export const leaderboardSnapshots = pgTable(
  "leaderboard_snapshots",
  {
    id: serial("id").primaryKey(),
    previousRanksJson: jsonb("previous_ranks_json")
      .$type<SnapshotRankEntry[]>()
      .notNull()
      .default([]),
    currentRanksJson: jsonb("current_ranks_json")
      .$type<SnapshotRankEntry[]>()
      .notNull()
      .default([]),
    reason: text("reason").notNull().default("publish"),
    triggeredByUserId: text("triggered_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("leaderboard_snapshots_created_idx").on(t.createdAt)]
);

export const deletionRequests = pgTable(
  "deletion_requests",
  {
    id: serial("id").primaryKey(),
    participantId: integer("participant_id").references(() => participants.id, {
      onDelete: "set null",
    }),
    publicId: text("public_id").notNull(),
    reason: text("reason"),
    status: text("status").notNull().default("pending"), // pending | approved | rejected | purged
    ipHash: text("ip_hash"),
    requestedAt: timestamp("requested_at", { withTimezone: true }).notNull().defaultNow(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    resolvedByUserId: text("resolved_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    notes: text("notes"),
  },
  (t) => [
    index("deletion_requests_status_idx").on(t.status, t.requestedAt),
    index("deletion_requests_public_id_idx").on(t.publicId),
  ]
);

export const tracesIdRegistry = pgTable("traces_id_registry", {
  id: text("id").primaryKey(),
  issuedAt: timestamp("issued_at", { withTimezone: true }).notNull().defaultNow(),
});

export const participantQrTokens = pgTable(
  "participant_qr_tokens",
  {
    id: serial("id").primaryKey(),
    participantId: integer("participant_id")
      .notNull()
      .references(() => participants.id, { onDelete: "cascade" }),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
  },
  (t) => [index("participant_qr_tokens_pid_idx").on(t.participantId)]
);

export const qrScanLog = pgTable(
  "qr_scan_log",
  {
    id: serial("id").primaryKey(),
    participantId: integer("participant_id").references(() => participants.id, {
      onDelete: "set null",
    }),
    tokenFingerprint: text("token_fingerprint"),
    tracesIdSnapshot: text("traces_id_snapshot"),
    participantNameSnapshot: text("participant_name_snapshot"),
    result: text("result").notNull(), // VALID | INACTIVE | PAYMENT_PENDING | REVOKED | NOT_FOUND | INVALID_FORMAT | DUPLICATE_RECENT
    source: text("source").notNull(), // camera | manual
    adminUserId: text("admin_user_id").references(() => users.id, { onDelete: "set null" }),
    adminEmailSnapshot: text("admin_email_snapshot"),
    scannedAt: timestamp("scanned_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("qr_scan_log_scanned_at_idx").on(t.scannedAt),
    index("qr_scan_log_participant_id_idx").on(t.participantId),
  ]
);

export const adminAuditLog = pgTable(
  "admin_audit_log",
  {
    id: serial("id").primaryKey(),
    actorUserId: text("actor_user_id").references(() => users.id, { onDelete: "set null" }),
    actorEmail: text("actor_email"),
    action: text("action").notNull(),
    targetType: text("target_type").notNull(),
    targetId: text("target_id"),
    before: jsonb("before").$type<Record<string, unknown> | null>(),
    after: jsonb("after").$type<Record<string, unknown> | null>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("admin_audit_log_created_at_idx").on(t.createdAt)]
);

export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull().defaultNow(),
  count: integer("count").notNull().default(1),
});

export const clubRepresentatives = pgTable(
  "club_representatives",
  {
    id: serial("id").primaryKey(),
    club: text("club").notNull().unique(),
    name: text("name").notNull().default("To be announced"),
    designation: text("designation").notNull().default("Club Representative"),
    photoUrl: text("photo_url"),
    displayOrder: integer("display_order").notNull().default(0),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("club_representatives_order_idx").on(t.displayOrder, t.club)]
);

export const acknowledgements = pgTable(
  "acknowledgements",
  {
    id: serial("id").primaryKey(),
    participantId: integer("participant_id").references(() => participants.id, {
      onDelete: "cascade",
    }),
    publicId: text("public_id").notNull(),
    category: text("category").notNull(), // music | dance
    storageKey: text("storage_key").notNull(),
    originalFilename: text("original_filename"),
    mimeType: text("mime_type").notNull().default("application/pdf"),
    fileSizeBytes: integer("file_size_bytes"),
    uploadedByUserId: text("uploaded_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    uploadedAt: timestamp("uploaded_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("acknowledgements_public_id_category_uidx").on(t.publicId, t.category),
    index("acknowledgements_participant_cat_idx").on(t.participantId, t.category),
  ]
);

export const accommodationConfig = pgTable("accommodation_config", {
  key: text("key").primaryKey(),
  coordinatorName: text("coordinator_name").notNull(),
  phoneDisplay: text("phone_display").notNull(),
  phoneE164: text("phone_e164").notNull(),
  whatsappE164: text("whatsapp_e164").notNull(),
  availabilityStatus: text("availability_status"),
  roomsNote: text("rooms_note"),
  feeNote: text("fee_note"),
  checkinTimings: text("checkin_timings"),
  rulesJson: jsonb("rules_json").$type<string[]>().notNull().default([]),
  instructionsJson: jsonb("instructions_json").$type<string[]>().notNull().default([]),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
