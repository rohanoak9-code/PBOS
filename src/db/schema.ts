// src/db/schema.ts
// PBOS Drizzle ORM Schema (v1)
// 8 entities: User, Container, Task, Goal, TaskGoal, Achievement, Medal, TaskArchive
//
// NOTE (fixed 2026-06-21): .default() does NOT imply .notNull() in Drizzle's
// type inference — a column with only .default() is still nullable at the
// TypeScript level. Every field that src/db/types.ts declares as required
// (non-null) needs .notNull() explicitly here, or repository return types
// silently widen to `T | null` and break every consumer. Enum-like text
// columns also need .$type<...>() or they infer as plain `string`, not the
// literal union types.ts expects.

import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';

// ============================================================================
// USERS
// ============================================================================

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  timezone: text('timezone').notNull().default('UTC'),
  preferences: text('preferences'), // JSON, nullable
  createdAt: text('created_at').notNull().default('CURRENT_TIMESTAMP'),
});

// ============================================================================
// CONTAINERS (Organization Layer)
// ============================================================================

export const containers = sqliteTable('containers', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  name: text('name').notNull(),
  description: text('description'),
  color: text('color'),
  icon: text('icon'),
  createdAt: text('created_at').notNull().default('CURRENT_TIMESTAMP'),
  updatedAt: text('updated_at').notNull().default('CURRENT_TIMESTAMP'),
});

// ============================================================================
// TASKS (Execution Layer)
// ============================================================================

export const tasks = sqliteTable('tasks', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  containerId: text('container_id').notNull(),
  parentTaskId: text('parent_task_id'), // nullable: self-join for subtasks
  title: text('title').notNull(),
  description: text('description'),
  status: text('status')
    .notNull()
    .default('active')
    .$type<'active' | 'completed' | 'abandoned'>(),
  priority: text('priority')
    .notNull()
    .default('medium')
    .$type<'low' | 'medium' | 'high'>(),
  scheduledDate: text('scheduled_date'), // YYYY-MM-DD
  dueDate: text('due_date'), // YYYY-MM-DD
  createdAt: text('created_at').notNull().default('CURRENT_TIMESTAMP'),
  completedAt: text('completed_at'),
  abandonedAt: text('abandoned_at'),
  moveCount: integer('move_count').notNull().default(0),
  skipCount: integer('skip_count').notNull().default(0),
  flashNote: text('flash_note'), // execution scratchpad, nullable, ephemeral
  updatedAt: text('updated_at').notNull().default('CURRENT_TIMESTAMP'),
});

// ============================================================================
// GOALS (Meaning Layer)
// ============================================================================

export const goals = sqliteTable('goals', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  title: text('title').notNull(),
  description: text('description'),
  targetDate: text('target_date'), // YYYY-MM-DD
  identity: text('identity'),
  targetHours: real('target_hours'),
  targetTasks: integer('target_tasks'),
  state: text('state')
    .notNull()
    .default('active')
    .$type<'active' | 'paused' | 'completed' | 'abandoned'>(),
  createdAt: text('created_at').notNull().default('CURRENT_TIMESTAMP'),
  completedAt: text('completed_at'),
  updatedAt: text('updated_at').notNull().default('CURRENT_TIMESTAMP'),
});

// ============================================================================
// TASK-GOAL JUNCTION (Many-to-Many)
// ============================================================================

export const taskGoals = sqliteTable('task_goals', {
  id: text('id').primaryKey(),
  taskId: text('task_id').notNull(),
  goalId: text('goal_id').notNull(),
  createdAt: text('created_at').notNull().default('CURRENT_TIMESTAMP'),
});

// ============================================================================
// ACHIEVEMENTS (Achievement Layer)
// ============================================================================

export const achievements = sqliteTable('achievements', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  goalId: text('goal_id').notNull(),
  completedDate: text('completed_date').notNull(), // YYYY-MM-DD
  originalTargetDate: text('original_target_date'), // goal.targetDate at completion
  durationDays: integer('duration_days'),
  taskCount: integer('task_count'),
  createdAt: text('created_at').notNull().default('CURRENT_TIMESTAMP'),
});

// ============================================================================
// MEDALS (Character Layer)
// ============================================================================

export const medals = sqliteTable('medals', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  achievementId: text('achievement_id').notNull(),
  medalType: text('medal_type')
    .notNull()
    .$type<
      | 'gold'
      | 'silver'
      | 'phoenix'
      | 'perseverance'
      | 'marathon'
      | 'master_builder'
      | 'evergreen'
    >(),
  metadata: text('metadata'), // JSON, nullable
  awardedAt: text('awarded_at').notNull().default('CURRENT_TIMESTAMP'),
});

// ============================================================================
// TASK ARCHIVE (Memory Layer)
// ============================================================================

export const taskArchive = sqliteTable('task_archive', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  originalTaskId: text('original_task_id'), // nullable: source task may be deleted
  title: text('title').notNull(),
  containerId: text('container_id').notNull(),
  createdAt: text('created_at'), // nullable — snapshot, matches types.ts
  completedAt: text('completed_at'),
  abandonedAt: text('abandoned_at'),
  finalStatus: text('final_status')
    .notNull()
    .$type<'completed' | 'abandoned'>(),
  moveCount: integer('move_count').notNull().default(0),
  skipCount: integer('skip_count').notNull().default(0),
  executionDays: integer('execution_days'),
  flashNoteSnapshot: text('flash_note_snapshot'),
  subtaskCount: integer('subtask_count').notNull().default(0),
  goalIds: text('goal_ids'), // JSON array, nullable
  archivedAt: text('archived_at').notNull().default('CURRENT_TIMESTAMP'),
});

// ============================================================================
// TABLE EXPORTS
// ============================================================================

export const tables = {
  users,
  containers,
  tasks,
  goals,
  taskGoals,
  achievements,
  medals,
  taskArchive,
};
