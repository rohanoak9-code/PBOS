// src/repositories/taskRepository.ts
// Task Repository — uses generateId() instead of uuid package
//
// SKIP_THRESHOLD: after this many skips the system asks
// "Continue or put on Hold?" — locked rule from PBOS_CONSTITUTION.
// Value is 25. Range 25-30 was discussed; 25 chosen as lower bound.
// Adjust here only — all consumers import this constant.

import { eq, and, isNull } from 'drizzle-orm';
import { generateId } from '../utils/id';
import { db } from '@db/index';
import { tasks, taskArchive } from '@db/schema';
import type { Task, TaskArchive } from '@db/types';

export const SKIP_THRESHOLD = 25;

export async function createTask(
  userId: string, containerId: string, title: string,
  options?: { description?: string; parentTaskId?: string; priority?: 'low'|'medium'|'high'; scheduledDate?: string; dueDate?: string; flashNote?: string; }
): Promise<Task> {
  const now = new Date().toISOString();
  const newTask: Task = {
    id: generateId(), userId, containerId,
    parentTaskId: options?.parentTaskId ?? null,
    title, description: options?.description ?? null,
    status: 'active', priority: options?.priority ?? 'medium',
    scheduledDate: options?.scheduledDate ?? null, dueDate: options?.dueDate ?? null,
    createdAt: now, completedAt: null, abandonedAt: null,
    moveCount: 0, skipCount: 0, flashNote: options?.flashNote ?? null, updatedAt: now,
  };
  await db.insert(tasks).values(newTask);
  return newTask;
}

export async function getTaskById(taskId: string): Promise<Task | null> {
  const result = await db.select().from(tasks).where(eq(tasks.id, taskId)).limit(1);
  return result[0] ?? null;
}

export async function getTasksForContainer(containerId: string): Promise<Task[]> {
  return await db.select().from(tasks).where(eq(tasks.containerId, containerId));
}

export async function getTasksForDate(userId: string, date: string): Promise<Task[]> {
  return await db.select().from(tasks).where(and(eq(tasks.userId, userId), eq(tasks.scheduledDate, date)));
}

export async function getSubtasksForTask(parentTaskId: string): Promise<Task[]> {
  return await db.select().from(tasks).where(eq(tasks.parentTaskId, parentTaskId));
}

export async function getActiveTasksForUser(userId: string): Promise<Task[]> {
  return await db.select().from(tasks).where(
    and(eq(tasks.userId, userId), eq(tasks.status, 'active'), isNull(tasks.parentTaskId))
  );
}

// Added for the Home/Containers merge (BTS 2).
// Returns EVERY task for the user — all statuses, all parent/subtask levels.
// This is the single source of truth loaded once into taskStore.allTasks so
// that deck display and container active/completed counts read from the same
// in-memory set instead of separate, independently-refreshed queries.
export async function getAllTasksForUser(userId: string): Promise<Task[]> {
  return await db.select().from(tasks).where(eq(tasks.userId, userId));
}

export async function updateTaskTitle(taskId: string, title: string): Promise<Task> {
  await db.update(tasks).set({ title, updatedAt: new Date().toISOString() }).where(eq(tasks.id, taskId));
  const t = await getTaskById(taskId); if (!t) throw new Error(`Task not found: ${taskId}`); return t;
}

export async function updateTaskDescription(taskId: string, description: string | null): Promise<Task> {
  await db.update(tasks).set({ description, updatedAt: new Date().toISOString() }).where(eq(tasks.id, taskId));
  const t = await getTaskById(taskId); if (!t) throw new Error(`Task not found: ${taskId}`); return t;
}

export async function updateTaskFlashNote(taskId: string, flashNote: string | null): Promise<Task> {
  await db.update(tasks).set({ flashNote, updatedAt: new Date().toISOString() }).where(eq(tasks.id, taskId));
  const t = await getTaskById(taskId); if (!t) throw new Error(`Task not found: ${taskId}`); return t;
}

export async function updateTaskScheduledDate(taskId: string, scheduledDate: string | null): Promise<Task> {
  await db.update(tasks).set({ scheduledDate, updatedAt: new Date().toISOString() }).where(eq(tasks.id, taskId));
  const t = await getTaskById(taskId); if (!t) throw new Error(`Task not found: ${taskId}`); return t;
}

export async function incrementMoveCount(taskId: string): Promise<Task> {
  const task = await getTaskById(taskId); if (!task) throw new Error(`Task not found: ${taskId}`);
  await db.update(tasks).set({ moveCount: task.moveCount + 1, updatedAt: new Date().toISOString() }).where(eq(tasks.id, taskId));
  const t = await getTaskById(taskId); if (!t) throw new Error(`Task not found: ${taskId}`); return t;
}

export async function incrementSkipCount(taskId: string): Promise<Task> {
  const task = await getTaskById(taskId); if (!task) throw new Error(`Task not found: ${taskId}`);
  await db.update(tasks).set({ skipCount: task.skipCount + 1, updatedAt: new Date().toISOString() }).where(eq(tasks.id, taskId));
  const t = await getTaskById(taskId); if (!t) throw new Error(`Task not found: ${taskId}`); return t;
}

// Called when user answers "Continue" to the skip-threshold prompt.
// Resets the counter so the prompt doesn't fire again immediately.
export async function resetSkipCount(taskId: string): Promise<Task> {
  await db.update(tasks).set({ skipCount: 0, updatedAt: new Date().toISOString() }).where(eq(tasks.id, taskId));
  const t = await getTaskById(taskId); if (!t) throw new Error(`Task not found: ${taskId}`); return t;
}

export async function moveTaskToTomorrow(taskId: string): Promise<Task> {
  const task = await getTaskById(taskId); if (!task) throw new Error(`Task not found: ${taskId}`);
  const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];
  await db.update(tasks).set({ scheduledDate: tomorrowStr, moveCount: task.moveCount + 1, updatedAt: new Date().toISOString() }).where(eq(tasks.id, taskId));
  const t = await getTaskById(taskId); if (!t) throw new Error(`Task not found: ${taskId}`); return t;
}

export async function completeTask(taskId: string): Promise<Task> {
  const now = new Date().toISOString();
  await db.update(tasks).set({ status: 'completed', completedAt: now, flashNote: null, updatedAt: now }).where(eq(tasks.id, taskId));
  const t = await getTaskById(taskId); if (!t) throw new Error(`Task not found: ${taskId}`); return t;
}

export async function abandonTask(taskId: string): Promise<Task> {
  const now = new Date().toISOString();
  await db.update(tasks).set({ status: 'abandoned', abandonedAt: now, updatedAt: now }).where(eq(tasks.id, taskId));
  const t = await getTaskById(taskId); if (!t) throw new Error(`Task not found: ${taskId}`); return t;
}

// "Put on Hold" — locked rule: abandoned and on-hold are the same state.
// Named separately here so call sites read clearly ("holdTask" rather than
// "abandonTask" from a skip-threshold prompt — same DB result, clearer intent).
export async function holdTask(taskId: string): Promise<Task> {
  return abandonTask(taskId);
}

export async function archiveTaskToHistory(taskId: string): Promise<TaskArchive> {
  const task = await getTaskById(taskId); if (!task) throw new Error(`Task not found: ${taskId}`);
  const now = new Date().toISOString();
  const archive: TaskArchive = {
    id: generateId(), userId: task.userId, originalTaskId: task.id,
    title: task.title, containerId: task.containerId,
    createdAt: task.createdAt, completedAt: task.completedAt, abandonedAt: task.abandonedAt,
    finalStatus: task.status === 'completed' ? 'completed' : 'abandoned',
    moveCount: task.moveCount, skipCount: task.skipCount,
    executionDays: task.createdAt ? Math.ceil((new Date(now).getTime() - new Date(task.createdAt).getTime()) / 86400000) : null,
    flashNoteSnapshot: task.flashNote, subtaskCount: 0, goalIds: null, archivedAt: now,
  };
  await db.insert(taskArchive).values(archive);
  return archive;
}
