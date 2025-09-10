import {
  users,
  samples,
  detectedSpecies,
  alerts,
  citizenContributions,
  predictions,
  type User,
  type UpsertUser,
  type Sample,
  type InsertSample,
  type DetectedSpecies,
  type InsertDetectedSpecies,
  type Alert,
  type InsertAlert,
  type CitizenContribution,
  type InsertCitizenContribution,
  type Prediction,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, sql } from "drizzle-orm";

export interface IStorage {
  // User operations - mandatory for Replit Auth
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Sample operations
  createSample(sample: InsertSample): Promise<Sample>;
  getSample(id: string): Promise<Sample | undefined>;
  getSamplesByUser(userId: string): Promise<Sample[]>;
  updateSampleStatus(id: string, status: string, fastaPath?: string): Promise<void>;
  
  // Species operations
  addDetectedSpecies(species: InsertDetectedSpecies): Promise<DetectedSpecies>;
  getDetectedSpeciesBySample(sampleId: string): Promise<DetectedSpecies[]>;
  
  // Alert operations
  createAlert(alert: InsertAlert): Promise<Alert>;
  getActiveAlerts(): Promise<Alert[]>;
  
  // Citizen science operations
  createCitizenContribution(contribution: InsertCitizenContribution): Promise<CitizenContribution>;
  getCitizenContributions(limit?: number): Promise<CitizenContribution[]>;
  
  // Analytics
  getDashboardStats(): Promise<{
    totalSamples: number;
    speciesDetected: number;
    endangeredSpecies: number;
    biodiversityIndex: number;
  }>;
  
  getTodayStats(): Promise<{
    samplesProcessed: number;
    newSpecies: number;
    citizenContributions: number;
    queueSize: number;
  }>;
  
  getTopContributors(): Promise<Array<{
    name: string;
    samples: number;
    points: number;
  }>>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async createSample(sample: InsertSample): Promise<Sample> {
    const [newSample] = await db.insert(samples).values(sample).returning();
    return newSample;
  }

  async getSample(id: string): Promise<Sample | undefined> {
    const [sample] = await db.select().from(samples).where(eq(samples.id, id));
    return sample;
  }

  async getSamplesByUser(userId: string): Promise<Sample[]> {
    return await db
      .select()
      .from(samples)
      .where(eq(samples.userId, userId))
      .orderBy(desc(samples.createdAt));
  }

  async updateSampleStatus(id: string, status: string, fastaPath?: string): Promise<void> {
    await db
      .update(samples)
      .set({
        status,
        ...(fastaPath && { fastaFilePath: fastaPath }),
        updatedAt: new Date(),
      })
      .where(eq(samples.id, id));
  }

  async addDetectedSpecies(species: InsertDetectedSpecies): Promise<DetectedSpecies> {
    const [newSpecies] = await db.insert(detectedSpecies).values(species).returning();
    return newSpecies;
  }

  async getDetectedSpeciesBySample(sampleId: string): Promise<DetectedSpecies[]> {
    return await db
      .select()
      .from(detectedSpecies)
      .where(eq(detectedSpecies.sampleId, sampleId))
      .orderBy(desc(detectedSpecies.confidence));
  }

  async createAlert(alert: InsertAlert): Promise<Alert> {
    const [newAlert] = await db.insert(alerts).values(alert).returning();
    return newAlert;
  }

  async getActiveAlerts(): Promise<Alert[]> {
    return await db
      .select()
      .from(alerts)
      .where(eq(alerts.isActive, true))
      .orderBy(desc(alerts.createdAt))
      .limit(10);
  }

  async createCitizenContribution(contribution: InsertCitizenContribution): Promise<CitizenContribution> {
    const [newContribution] = await db
      .insert(citizenContributions)
      .values(contribution)
      .returning();
    return newContribution;
  }

  async getCitizenContributions(limit = 10): Promise<CitizenContribution[]> {
    return await db
      .select()
      .from(citizenContributions)
      .orderBy(desc(citizenContributions.createdAt))
      .limit(limit);
  }

  async getDashboardStats(): Promise<{
    totalSamples: number;
    speciesDetected: number;
    endangeredSpecies: number;
    biodiversityIndex: number;
  }> {
    const [totalSamples] = await db
      .select({ count: sql<number>`cast(count(*) as int)` })
      .from(samples);

    const [speciesCount] = await db
      .select({ count: sql<number>`cast(count(distinct species_name) as int)` })
      .from(detectedSpecies);

    const [endangeredCount] = await db
      .select({ count: sql<number>`cast(count(*) as int)` })
      .from(detectedSpecies)
      .where(eq(detectedSpecies.isEndangered, true));

    // Simple biodiversity index calculation
    const biodiversityIndex = speciesCount.count > 0 ? 
      Math.min(10, Math.log(speciesCount.count) * 2.5) : 0;

    return {
      totalSamples: totalSamples.count || 0,
      speciesDetected: speciesCount.count || 0,
      endangeredSpecies: endangeredCount.count || 0,
      biodiversityIndex: Math.round(biodiversityIndex * 100) / 100,
    };
  }

  async getTodayStats(): Promise<{
    samplesProcessed: number;
    newSpecies: number;
    citizenContributions: number;
    queueSize: number;
  }> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [processedSamples] = await db
      .select({ count: sql<number>`cast(count(*) as int)` })
      .from(samples)
      .where(sql`created_at >= ${today}`);

    const [newSpecies] = await db
      .select({ count: sql<number>`cast(count(*) as int)` })
      .from(detectedSpecies)
      .where(sql`created_at >= ${today}`);

    const [contributions] = await db
      .select({ count: sql<number>`cast(count(*) as int)` })
      .from(citizenContributions)
      .where(sql`created_at >= ${today}`);

    const [queueSize] = await db
      .select({ count: sql<number>`cast(count(*) as int)` })
      .from(samples)
      .where(eq(samples.status, "pending"));

    return {
      samplesProcessed: processedSamples.count || 0,
      newSpecies: newSpecies.count || 0,
      citizenContributions: contributions.count || 0,
      queueSize: queueSize.count || 0,
    };
  }

  async getTopContributors(): Promise<Array<{
    name: string;
    samples: number;
    points: number;
  }>> {
    const result = await db
      .select({
        name: sql<string>`COALESCE(${users.firstName} || ' ' || ${users.lastName}, ${users.email})`,
        points: sql<number>`cast(sum(${citizenContributions.points}) as int)`,
        samples: sql<number>`cast(count(${citizenContributions.id}) as int)`,
      })
      .from(citizenContributions)
      .innerJoin(users, eq(citizenContributions.userId, users.id))
      .groupBy(users.id, users.firstName, users.lastName, users.email)
      .orderBy(desc(sql`sum(${citizenContributions.points})`))
      .limit(5);

    return result.map(row => ({
      name: row.name || 'Anonymous',
      samples: row.samples || 0,
      points: row.points || 0,
    }));
  }
}

export const storage = new DatabaseStorage();
