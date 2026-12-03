// src/db/types.ts
// TypeScript types for PBOS entities (v1)

// ============================================================================
// USER
// ============================================================================

export interface User {
  id: string;
  timezone: string;
  preferences: string | null; // JSON
  createdAt: string;
}

// ============================================================================
// CONTAINER (Organization Layer)
// ============================================================================

export interface Container {
  id: string;
  userId: string;
  name: string;
  description: string | null;
  color: string | null;
  icon: string | null;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// TASK (Execution Layer)
// ============================================================================

export interface Task {
  id: string;
  userId: string;
  containerId: string;
  parentTaskId: string | null; // self-join for subtasks
  title: string;
  description: string | null;
  status: 'active' | 'completed' | 'abandoned';
  priority: 'low' | 'medium' | 'high';
  scheduledDate: string | null; // YYYY-MM-DD
  dueDate: string | null; // YYYY-MM-DD
  createdAt: string;
  completedAt: string | null;
  abandonedAt: string | null;
  moveCount: number;
  skipCount: number;
  flashNote: string | null;
  updatedAt: string;
}

// ============================================================================
// GOAL (Meaning Layer)
// ============================================================================

export interface Goal {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  targetDate: string | null; // YYYY-MM-DD
  identity: string | null;
  targetHours: number | null;
  targetTasks: number | null;
  state: 'active' | 'paused' | 'completed' | 'abandoned';
  createdAt: string;
  completedAt: string | null;
  updatedAt: string;
}

// ============================================================================
// TASK-GOAL (Many-to-Many)
// ============================================================================

export interface TaskGoal {
  id: string;
  taskId: string;
  goalId: string;
  createdAt: string;
}

// ============================================================================
// ACHIEVEMENT (Achievement Layer)
// ============================================================================

export interface Achievement {
  id: string;
  userId: string;
  goalId: string;
  completedDate: string; // YYYY-MM-DD
  originalTargetDate: string | null; // goal.targetDate at completion
  durationDays: number | null;
  taskCount: number | null;
  createdAt: string;
}

// ============================================================================
// MEDAL (Character Layer)
// ============================================================================

export interface Medal {
  id: string;
  userId: string;
  achievementId: string;
  medalType: 'gold' | 'silver' | 'phoenix' | 'perseverance' | 'marathon' | 'master_builder' | 'evergreen';
  metadata: string | null; // JSON
  awardedAt: string;
}

// ============================================================================
// TASK ARCHIVE (Memory Layer)
// ============================================================================

export interface TaskArchive {
  id: string;
  userId: string;
  originalTaskId: string | null;
  title: string;
  containerId: string;
  createdAt: string | null;
  completedAt: string | null;
  abandonedAt: string | null;
  finalStatus: 'completed' | 'abandoned';
  moveCount: number;
  skipCount: number;
  executionDays: number | null;
  flashNoteSnapshot: string | null;
  subtaskCount: number;
  goalIds: string | null; // JSON array
  archivedAt: string;
}

// ============================================================================
// COMPUTED TYPES
// ============================================================================

export interface TaskWithGoals extends Task {
  goals: Goal[];
}

export interface GoalWithProgress extends Goal {
  progress: number; // 0-100
  linkedTaskCount: number;
  completedTaskCount: number;
}

export interface AchievementWithMedals extends Achievement {
  goal: Goal;
  medals: Medal[];
}

export enum TaskStatus {
  ACTIVE = 'active',
  COMPLETED = 'completed',
  ABANDONED = 'abandoned',
}

export enum GoalState {
  ACTIVE = 'active',
  PAUSED = 'paused',
  COMPLETED = 'completed',
  ABANDONED = 'abandoned',
}
