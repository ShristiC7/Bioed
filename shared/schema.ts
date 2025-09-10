import { sql } from "drizzle-orm";
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  numeric,
  integer,
  boolean,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table - mandatory for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table - mandatory for Replit Auth
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// eDNA Samples
export const samples = pgTable("samples", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sampleId: varchar("sample_id").notNull().unique(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  latitude: numeric("latitude", { precision: 10, scale: 7 }).notNull(),
  longitude: numeric("longitude", { precision: 10, scale: 7 }).notNull(),
  depth: integer("depth"),
  collectionDate: timestamp("collection_date").notNull(),
  originalFilename: varchar("original_filename"),
  fastaFilePath: varchar("fasta_file_path"),
  status: varchar("status").notNull().default("pending"), // pending, processing, completed, failed
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Species detection results
export const detectedSpecies = pgTable("detected_species", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sampleId: varchar("sample_id").references(() => samples.id).notNull(),
  speciesName: varchar("species_name").notNull(),
  scientificName: varchar("scientific_name").notNull(),
  confidence: numeric("confidence", { precision: 5, scale: 4 }).notNull(),
  readCount: integer("read_count").notNull(),
  abundance: varchar("abundance").notNull(), // low, medium, high, very_high
  iucnStatus: varchar("iucn_status"), // least_concern, near_threatened, vulnerable, endangered, critically_endangered
  isInvasive: boolean("is_invasive").default(false),
  isEndangered: boolean("is_endangered").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Conservation alerts
export const alerts = pgTable("alerts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sampleId: varchar("sample_id").references(() => samples.id).notNull(),
  speciesId: varchar("species_id").references(() => detectedSpecies.id).notNull(),
  alertType: varchar("alert_type").notNull(), // endangered, invasive, new_discovery
  title: varchar("title").notNull(),
  description: text("description").notNull(),
  severity: varchar("severity").notNull().default("medium"), // low, medium, high, critical
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Citizen science contributions
export const citizenContributions = pgTable("citizen_contributions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  latitude: numeric("latitude", { precision: 10, scale: 7 }).notNull(),
  longitude: numeric("longitude", { precision: 10, scale: 7 }).notNull(),
  location: varchar("location"),
  imagePath: varchar("image_path"),
  notes: text("notes"),
  verified: boolean("verified").default(false),
  points: integer("points").default(10),
  createdAt: timestamp("created_at").defaultNow(),
});

// Biodiversity predictions
export const predictions = pgTable("predictions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  location: varchar("location").notNull(),
  latitude: numeric("latitude", { precision: 10, scale: 7 }).notNull(),
  longitude: numeric("longitude", { precision: 10, scale: 7 }).notNull(),
  predictedChange: numeric("predicted_change", { precision: 5, scale: 2 }).notNull(),
  confidence: numeric("confidence", { precision: 5, scale: 4 }).notNull(),
  timeframe: varchar("timeframe").notNull().default("30_days"),
  modelVersion: varchar("model_version").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Insert schemas
export const insertSampleSchema = createInsertSchema(samples).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertDetectedSpeciesSchema = createInsertSchema(detectedSpecies).omit({
  id: true,
  createdAt: true,
});

export const insertAlertSchema = createInsertSchema(alerts).omit({
  id: true,
  createdAt: true,
});

export const insertCitizenContributionSchema = createInsertSchema(citizenContributions).omit({
  id: true,
  createdAt: true,
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type Sample = typeof samples.$inferSelect;
export type InsertSample = z.infer<typeof insertSampleSchema>;
export type DetectedSpecies = typeof detectedSpecies.$inferSelect;
export type InsertDetectedSpecies = z.infer<typeof insertDetectedSpeciesSchema>;
export type Alert = typeof alerts.$inferSelect;
export type InsertAlert = z.infer<typeof insertAlertSchema>;
export type CitizenContribution = typeof citizenContributions.$inferSelect;
export type InsertCitizenContribution = z.infer<typeof insertCitizenContributionSchema>;
export type Prediction = typeof predictions.$inferSelect;
