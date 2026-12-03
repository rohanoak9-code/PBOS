import { and, eq, isNotNull } from 'drizzle-orm';
import { db } from '@db/index';
import { containers, goals, taskGoals, tasks, users } from '@db/schema';
import { generateId } from '../utils/id';

export const LOCAL_USER_ID = 'user_001';

export interface JourneyDraft {
  title: string;
  identity: string;
  firstTask: string;
  hours: string;
  taskCount: string;
}

function optionalTarget(value: string, whole: boolean): number | null {
  const input = value.trim();
  if (!input) return null;
  const valid = whole ? /^\d+$/.test(input) : /^(?:\d+\.?\d*|\.\d+)$/.test(input);
  const number = Number(input);
  if (!valid || !Number.isFinite(number) || number <= 0 || number > Number.MAX_SAFE_INTEGER) {
    throw new Error(whole ? 'Enter a positive whole number for tasks.' : 'Enter a positive number for hours.');
  }
  return number;
}

export function saveFirstJourney(draft: JourneyDraft) {
  const title = draft.title.trim();
  const identity = draft.identity.trim();
  const firstTask = draft.firstTask.trim();
  if (!title || !identity || !firstTask) throw new Error('Enter a journey name, identity and first task.');
  const targetHours = optionalTarget(draft.hours, false);
  const targetTasks = optionalTarget(draft.taskCount, true);
  const now = new Date().toISOString();
  const userId = LOCAL_USER_ID;

  db.transaction((tx) => {
    // Only onboarding writes identity. Retrying a completed setup is harmless.
    const existing = tx.select({ id: goals.id }).from(goals)
      .where(and(eq(goals.userId, userId), isNotNull(goals.identity))).limit(1).get();
    if (existing) return;
    tx.insert(users).values({ id: userId, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', createdAt: now })
      .onConflictDoNothing().run();
    const general = tx.select({ id: containers.id }).from(containers)
      .where(and(eq(containers.userId, userId), eq(containers.name, 'General'))).limit(1).get();
    const containerId = general?.id ?? generateId();
    if (!general) {
      tx.insert(containers).values({ id: containerId, userId, name: 'General', createdAt: now, updatedAt: now }).run();
    }
    const goalId = generateId();
    const taskId = generateId();
    tx.insert(goals).values({ id: goalId, userId, title, identity, targetHours, targetTasks, createdAt: now, updatedAt: now }).run();
    tx.insert(tasks).values({ id: taskId, userId, containerId, title: firstTask, createdAt: now, updatedAt: now }).run();
    tx.insert(taskGoals).values({ id: generateId(), goalId, taskId, createdAt: now }).run();
  });
}
