// src/db/seed.ts
// CA Intermediate study schedule seed data.
// Uses generateId() — no uuid package, no crypto dependency.

import { eq } from 'drizzle-orm';
import { generateId } from '../utils/id';
import { db } from './index';
import { users, containers, tasks, goals, taskGoals } from './schema';

const USER_ID = 'user_001';

interface SeedTask {
  id: string;
  containerId: string;
  title: string;
  flashNote: string | null;
  goalId: string;
}

export async function seedCASampleData(): Promise<void> {
  const now = new Date().toISOString();

  // Guard: check tasks not user (handles partial seeds)
  const existingTasks = await db
    .select({ id: tasks.id })
    .from(tasks)
    .where(eq(tasks.userId, USER_ID))
    .limit(1);

  if (existingTasks.length > 0) {
    console.log('[PBOS seed] Tasks already exist — skipping');
    return;
  }

  console.log('[PBOS seed] Inserting CA study data...');

  // User — ignore duplicate from any prior partial seed
  try {
    await db.insert(users).values({ id: USER_ID, timezone: 'Asia/Kolkata', createdAt: now });
  } catch {
    console.log('[PBOS seed] user_001 already exists, continuing...');
  }

  // Containers
  const contIds = {
    audit:    generateId(),
    law:      generateId(),
    tax:      generateId(),
    accounts: generateId(),
    health:   generateId(),
    growth:   generateId(),
  };

  await db.insert(containers).values([
    { id: contIds.audit,    userId: USER_ID, name: 'CA Inter Audit',    color: '#6366F1', icon: null, description: 'Auditing & Assurance — Group 2',             createdAt: now, updatedAt: now },
    { id: contIds.law,      userId: USER_ID, name: 'CA Inter Law',      color: '#F59E0B', icon: null, description: 'Corporate & Other Laws — Group 1',           createdAt: now, updatedAt: now },
    { id: contIds.tax,      userId: USER_ID, name: 'CA Inter Tax',      color: '#10B981', icon: null, description: 'Income Tax + GST — Group 1',                 createdAt: now, updatedAt: now },
    { id: contIds.accounts, userId: USER_ID, name: 'CA Inter Accounts', color: '#EF4444', icon: null, description: 'Accounting & Advanced Accounting — Group 1', createdAt: now, updatedAt: now },
    { id: contIds.health,   userId: USER_ID, name: 'Health',            color: '#EC4899', icon: null, description: null,                                          createdAt: now, updatedAt: now },
    { id: contIds.growth,   userId: USER_ID, name: 'Personal Growth',   color: '#8B5CF6', icon: null, description: null,                                          createdAt: now, updatedAt: now },
  ]);

  // Goals
  const goalIds = {
    group1:     generateId(),
    group2:     generateId(),
    discipline: generateId(),
  };

  await db.insert(goals).values([
    { id: goalIds.group1,     userId: USER_ID, title: 'Pass CA Intermediate — Group 1', description: 'Accounting · Corporate Laws · Cost Accounting · Taxation',   targetDate: '2026-11-15', state: 'active', createdAt: now, completedAt: null, updatedAt: now },
    { id: goalIds.group2,     userId: USER_ID, title: 'Pass CA Intermediate — Group 2', description: 'Advanced Accounting · Auditing · EIS · FM & Economics',      targetDate: '2027-05-15', state: 'active', createdAt: now, completedAt: null, updatedAt: now },
    { id: goalIds.discipline, userId: USER_ID, title: 'Build Study Discipline',          description: 'Consistent daily routine through exam prep',                 targetDate: '2026-08-31', state: 'active', createdAt: now, completedAt: null, updatedAt: now },
  ]);

  // Tasks
  const seedTasks: SeedTask[] = [
    { id: generateId(), containerId: contIds.audit,    goalId: goalIds.group2,     title: 'Study SA 315 — Understanding the Entity',               flashNote: 'Focus on risk assessment procedures — Section 3.2' },
    { id: generateId(), containerId: contIds.audit,    goalId: goalIds.group2,     title: 'Revise SA 200 to SA 265',                                flashNote: 'Quick summary notes — 2 pages per standard max' },
    { id: generateId(), containerId: contIds.audit,    goalId: goalIds.group2,     title: 'Practice MCQs — Audit Sampling',                         flashNote: 'Minimum 50 MCQs today' },
    { id: generateId(), containerId: contIds.audit,    goalId: goalIds.group2,     title: 'Audit of Limited Companies — Chapter 12',                flashNote: 'Cover CARO 2020 requirements' },
    { id: generateId(), containerId: contIds.audit,    goalId: goalIds.group2,     title: 'Mock Test — Standards on Auditing',                      flashNote: null },
    { id: generateId(), containerId: contIds.law,      goalId: goalIds.group1,     title: 'Company Law — Appointment & Qualification of Directors',  flashNote: null },
    { id: generateId(), containerId: contIds.law,      goalId: goalIds.group1,     title: 'Meetings and Resolutions — Board & General',             flashNote: 'Types of meetings · quorum · proxies · voting procedures' },
    { id: generateId(), containerId: contIds.law,      goalId: goalIds.group1,     title: 'Dividend Provisions under Companies Act',                 flashNote: null },
    { id: generateId(), containerId: contIds.tax,      goalId: goalIds.group1,     title: 'Income Tax — Salary Head Revision',                      flashNote: 'Section 10 exemptions — memorise the full list' },
    { id: generateId(), containerId: contIds.tax,      goalId: goalIds.group1,     title: 'GST — Input Tax Credit Conditions',                      flashNote: 'Section 16 conditions + blocked credits u/s 17(5)' },
    { id: generateId(), containerId: contIds.tax,      goalId: goalIds.group1,     title: 'TDS Provisions — Section 194C and 194J',                 flashNote: null },
    { id: generateId(), containerId: contIds.tax,      goalId: goalIds.group1,     title: 'Advance Tax Computation — Problem Set 3',                flashNote: 'Instalment dates: 15 Jun · 15 Sep · 15 Dec · 15 Mar' },
    { id: generateId(), containerId: contIds.accounts, goalId: goalIds.group1,     title: 'AS 22 — Deferred Tax Accounting Problems',               flashNote: 'Timing differences vs temporary differences' },
    { id: generateId(), containerId: contIds.accounts, goalId: goalIds.group1,     title: 'Consolidated Financial Statements — Chapter 6',          flashNote: null },
    { id: generateId(), containerId: contIds.health,   goalId: goalIds.discipline, title: 'Morning walk — 30 minutes',                              flashNote: null },
    { id: generateId(), containerId: contIds.growth,   goalId: goalIds.discipline, title: "Plan tomorrow's study schedule",                         flashNote: 'Block time slots per subject · include breaks' },
  ];

  await db.insert(tasks).values(
    seedTasks.map((t) => ({
      id: t.id, userId: USER_ID, containerId: t.containerId,
      parentTaskId: null, title: t.title, description: null,
      status: 'active' as const, priority: 'medium' as const,
      scheduledDate: null, dueDate: null,
      createdAt: now, completedAt: null, abandonedAt: null,
      moveCount: 0, skipCount: 0, flashNote: t.flashNote, updatedAt: now,
    }))
  );

  await db.insert(taskGoals).values(
    seedTasks.map((t) => ({
      id: generateId(), taskId: t.id, goalId: t.goalId, createdAt: now,
    }))
  );

  console.log('[PBOS seed] CA sample data inserted — 6 containers, 3 goals, 16 tasks');
}
