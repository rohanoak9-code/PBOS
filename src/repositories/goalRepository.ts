// src/repositories/goalRepository.ts
// Goal Repository — Meaning Layer persistence
// Uses generateId() — no uuid dependency

import { eq, and, inArray } from 'drizzle-orm';
import { generateId } from '../utils/id';
import { db } from '@db/index';
import { goals, tasks, taskGoals } from '@db/schema';
import type { Goal, Task } from '@db/types';

// ── Read ──────────────────────────────────────────────────────────────────────

export async function getGoalsForUser(
  userId: string,
  stateFilter?: Goal['state']
): Promise<Goal[]> {
  if (stateFilter) {
    return await db
      .select()
      .from(goals)
      .where(and(eq(goals.userId, userId), eq(goals.state, stateFilter)));
  }
  return await db.select().from(goals).where(eq(goals.userId, userId));
}

export async function getGoalById(goalId: string): Promise<Goal | null> {
  const result = await db
    .select()
    .from(goals)
    .where(eq(goals.id, goalId))
    .limit(1);
  return result[0] ?? null;
}

// Returns all tasks linked to a goal via the task_goals junction table.
export async function getTasksForGoal(goalId: string): Promise<Task[]> {
  const links = await db
    .select({ taskId: taskGoals.taskId })
    .from(taskGoals)
    .where(eq(taskGoals.goalId, goalId));

  if (links.length === 0) return [];

  const taskIds = links.map((l) => l.taskId);
  return await db.select().from(tasks).where(inArray(tasks.id, taskIds));
}

// Returns { completed, total, percentage } for a goal.
// total = non-abandoned tasks; percentage = completed / total * 100
export async function calculateGoalProgress(
  goalId: string
): Promise<{ completed: number; total: number; percentage: number }> {
  const goalTasks = await getTasksForGoal(goalId);
  const total = goalTasks.filter((t) => t.status !== 'abandoned').length;
  const completed = goalTasks.filter((t) => t.status === 'completed').length;
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { completed, total, percentage };
}

// Returns all goals a task is linked to.
export async function getGoalsForTask(taskId: string): Promise<Goal[]> {
  const links = await db
    .select({ goalId: taskGoals.goalId })
    .from(taskGoals)
    .where(eq(taskGoals.taskId, taskId));

  if (links.length === 0) return [];

  const goalIds = links.map((l) => l.goalId);
  return await db.select().from(goals).where(inArray(goals.id, goalIds));
}

// Called right after a task is marked complete. Returns any ACTIVE goals
// linked to that task which now have zero remaining incomplete tasks —
// i.e. goals that just became "fully done" as a result of this completion.
//
// This is the trigger for the "Have you forgotten anything?" prompt.
// It does NOT change goal state itself — caller decides what to do with
// the result (show confirmation, then call updateGoalState if confirmed).
export async function getNewlyCompletableGoalsForTask(
  taskId: string
): Promise<Goal[]> {
  const linkedGoals = await getGoalsForTask(taskId);
  const activeGoals = linkedGoals.filter((g) => g.state === 'active');
  if (activeGoals.length === 0) return [];

  const newlyComplete: Goal[] = [];
  for (const goal of activeGoals) {
    const { completed, total } = await calculateGoalProgress(goal.id);
    // total > 0 guards against goals with zero non-abandoned tasks ever
    // qualifying — an empty goal is not "complete," it's just empty.
    if (total > 0 && completed === total) {
      newlyComplete.push(goal);
    }
  }
  return newlyComplete;
}

// ── Write ─────────────────────────────────────────────────────────────────────

export async function createGoal(
  userId: string,
  title: string,
  options?: { description?: string; targetDate?: string }
): Promise<Goal> {
  const now = new Date().toISOString();
  const newGoal: Goal = {
    id: generateId(),
    userId,
    title,
    description: options?.description ?? null,
    targetDate: options?.targetDate ?? null,
    identity: null,
    targetHours: null,
    targetTasks: null,
    state: 'active',
    createdAt: now,
    completedAt: null,
    updatedAt: now,
  };
  await db.insert(goals).values(newGoal);
  return newGoal;
}

export async function updateGoalState(
  goalId: string,
  state: Goal['state']
): Promise<Goal> {
  const now = new Date().toISOString();
  const completedAt = state === 'completed' ? now : null;
  await db
    .update(goals)
    .set({ state, completedAt, updatedAt: now })
    .where(eq(goals.id, goalId));
  const g = await getGoalById(goalId);
  if (!g) throw new Error(`Goal not found: ${goalId}`);
  return g;
}

export async function linkTaskToGoal(
  taskId: string,
  goalId: string
): Promise<void> {
  const now = new Date().toISOString();
  await db
    .insert(taskGoals)
    .values({ id: generateId(), taskId, goalId, createdAt: now });
}

export async function unlinkTaskFromGoal(
  taskId: string,
  goalId: string
): Promise<void> {
  await db
    .delete(taskGoals)
    .where(and(eq(taskGoals.taskId, taskId), eq(taskGoals.goalId, goalId)));
}
