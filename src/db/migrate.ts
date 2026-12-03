// src/db/migrate.ts
//
// Creates all PBOS tables using individual execAsync calls.
// One statement per call — most reliable across expo-sqlite versions.
// Async throughout so App.tsx can await completion before rendering.

import { expoDb } from './index';

const STATEMENTS = [
  `PRAGMA journal_mode = WAL`,

  `CREATE TABLE IF NOT EXISTS users (
    id          TEXT PRIMARY KEY NOT NULL,
    timezone    TEXT NOT NULL DEFAULT 'UTC',
    preferences TEXT,
    created_at  TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS containers (
    id          TEXT PRIMARY KEY NOT NULL,
    user_id     TEXT NOT NULL,
    name        TEXT NOT NULL,
    description TEXT,
    color       TEXT,
    icon        TEXT,
    created_at  TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS tasks (
    id             TEXT    PRIMARY KEY NOT NULL,
    user_id        TEXT    NOT NULL,
    container_id   TEXT    NOT NULL,
    parent_task_id TEXT,
    title          TEXT    NOT NULL,
    description    TEXT,
    status         TEXT    NOT NULL DEFAULT 'active',
    priority       TEXT    NOT NULL DEFAULT 'medium',
    scheduled_date TEXT,
    due_date       TEXT,
    created_at     TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at   TEXT,
    abandoned_at   TEXT,
    move_count     INTEGER NOT NULL DEFAULT 0,
    skip_count     INTEGER NOT NULL DEFAULT 0,
    flash_note     TEXT,
    updated_at     TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS goals (
    id           TEXT PRIMARY KEY NOT NULL,
    user_id      TEXT NOT NULL,
    title        TEXT NOT NULL,
    description  TEXT,
    target_date  TEXT,
    state        TEXT NOT NULL DEFAULT 'active',
    created_at   TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at TEXT,
    updated_at   TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS task_goals (
    id         TEXT PRIMARY KEY NOT NULL,
    task_id    TEXT NOT NULL,
    goal_id    TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS achievements (
    id                   TEXT    PRIMARY KEY NOT NULL,
    user_id              TEXT    NOT NULL,
    goal_id              TEXT    NOT NULL,
    completed_date       TEXT    NOT NULL,
    original_target_date TEXT,
    duration_days        INTEGER,
    task_count           INTEGER,
    created_at           TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS medals (
    id             TEXT PRIMARY KEY NOT NULL,
    user_id        TEXT NOT NULL,
    achievement_id TEXT NOT NULL,
    medal_type     TEXT NOT NULL,
    metadata       TEXT,
    awarded_at     TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS task_archive (
    id                  TEXT    PRIMARY KEY NOT NULL,
    user_id             TEXT    NOT NULL,
    original_task_id    TEXT,
    title               TEXT    NOT NULL,
    container_id        TEXT    NOT NULL,
    created_at          TEXT,
    completed_at        TEXT,
    abandoned_at        TEXT,
    final_status        TEXT    NOT NULL,
    move_count          INTEGER NOT NULL DEFAULT 0,
    skip_count          INTEGER NOT NULL DEFAULT 0,
    execution_days      INTEGER,
    flash_note_snapshot TEXT,
    subtask_count       INTEGER NOT NULL DEFAULT 0,
    goal_ids            TEXT,
    archived_at         TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
];

export async function initializeTables(): Promise<void> {
  for (const stmt of STATEMENTS) {
    await expoDb.execAsync(stmt);
  }
  expoDb.withTransactionSync(() => {
    const columns = expoDb.getAllSync<{ name: string }>('PRAGMA table_info(goals)');
    const fields = { identity: 'TEXT', target_hours: 'REAL', target_tasks: 'INTEGER' };
    for (const [name, type] of Object.entries(fields)) {
      if (!columns.some((column) => column.name === name)) {
        expoDb.execSync(`ALTER TABLE goals ADD COLUMN ${name} ${type}`);
      }
    }
  });
  console.log('[PBOS migrate] All tables ready');
}
