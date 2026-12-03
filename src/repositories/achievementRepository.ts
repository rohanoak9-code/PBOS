// src/repositories/achievementRepository.ts
// Achievement and Medal repositories — Memory layer CRUD

import { db } from '@db/index';
import { achievements, medals } from '@db/schema';
import { eq, and } from 'drizzle-orm';
import type { Achievement, Medal } from '@db/types';
import { v4 as uuidv4 } from 'uuid';

// ============================================================================
// ACHIEVEMENT CRUD
// ============================================================================

export async function createAchievement(
  userId: string,
  goalId: string,
  completedDate: string,
  taskCount: number,
  originalTargetDate?: string,
  durationDays?: number
): Promise<Achievement> {
  const achievementId = uuidv4();

  const result = await db
    .insert(achievements)
    .values({
      id: achievementId,
      userId,
      goalId,
      completedDate,
      originalTargetDate: originalTargetDate || null,
      durationDays: durationDays || null,
      taskCount,
      createdAt: new Date().toISOString(),
    })
    .returning();

  return result[0] as Achievement;
}

export async function getAchievementById(achievementId: string): Promise<Achievement | null> {
  const result = await db
    .select()
    .from(achievements)
    .where(eq(achievements.id, achievementId));

  return result[0] || null;
}

export async function getAchievementsForUser(userId: string): Promise<Achievement[]> {
  return db
    .select()
    .from(achievements)
    .where(eq(achievements.userId, userId));
}

export async function getAchievementForGoal(goalId: string): Promise<Achievement | null> {
  const result = await db
    .select()
    .from(achievements)
    .where(eq(achievements.goalId, goalId));

  return result[0] || null;
}

// ============================================================================
// MEDAL CRUD
// ============================================================================

export async function awardMedal(
  userId: string,
  achievementId: string,
  medalType: Medal['medalType'],
  metadata?: Record<string, unknown>
): Promise<Medal> {
  const medalId = uuidv4();

  const result = await db
    .insert(medals)
    .values({
      id: medalId,
      userId,
      achievementId,
      medalType,
      metadata: metadata ? JSON.stringify(metadata) : null,
      awardedAt: new Date().toISOString(),
    })
    .returning();

  return result[0] as Medal;
}

export async function getMedalsForAchievement(achievementId: string): Promise<Medal[]> {
  return db
    .select()
    .from(medals)
    .where(eq(medals.achievementId, achievementId));
}

export async function getMedalsForUser(userId: string): Promise<Medal[]> {
  return db
    .select()
    .from(medals)
    .where(eq(medals.userId, userId));
}

export async function hasMedalType(
  achievementId: string,
  medalType: Medal['medalType']
): Promise<boolean> {
  const result = await db
    .select()
    .from(medals)
    .where(
      and(
        eq(medals.achievementId, achievementId),
        eq(medals.medalType, medalType)
      )
    );

  return result.length > 0;
}

// ============================================================================
// MUSEUM QUERY (Memory Layer Read-Only)
// ============================================================================

export interface MuseumEntry {
  achievement: Achievement;
  medals: Medal[];
}

export async function getMuseumForUser(userId: string): Promise<MuseumEntry[]> {
  const userAchievements = await getAchievementsForUser(userId);

  const museum: MuseumEntry[] = await Promise.all(
    userAchievements.map(async (achievement) => ({
      achievement,
      medals: await getMedalsForAchievement(achievement.id),
    }))
  );

  return museum;
}
