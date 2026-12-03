// src/stores/taskStore.ts
// Task Store — Execution Layer
//
// Phase 4C additions (2026-06-25):
//   loadDeckForUser  — loads all active top-level tasks for the Home deck
//   skipTask         — increments skipCount, updates local state
//   moveTask         — moves to tomorrow, increments moveCount, updates local state
//
// BTS 2 addition (Home/Containers merge):
//   allTasks + loadAllTasksForUser — the full, unfiltered task set for the
//   current user (every status, every parent/subtask level). This is the
//   single source of truth the merged Home screen reads from for both the
//   deck AND container active/completed counts, so the two views can never
//   go out of sync with each other.
//
//   `tasks` (deck-scoped) is left completely untouched — other screens may
//   still depend on its existing load functions replacing it wholesale, and
//   we don't want to risk breaking those by repurposing it. `allTasks` is
//   purely additive. Every mutation that already patches `tasks` in place
//   now also patches `allTasks` in place, so no consumer of either field
//   ever needs to refetch after a create/complete/skip/move.

import { create } from 'zustand';
import type { Task } from '@db/types';
import * as taskRepository from '@repositories/taskRepository';

interface TaskStoreState {
  tasks: Task[];
  allTasks: Task[];
  loading: boolean;
  error: string | null;

  // Load
  loadTasksForContainer: (containerId: string) => Promise<void>;
  loadTasksForDate: (userId: string, date: string) => Promise<void>;
  loadSubtasks: (parentTaskId: string) => Promise<void>;
  loadDeckForUser: (userId: string) => Promise<void>;   // Phase 4C
  loadAllTasksForUser: (userId: string) => Promise<void>; // BTS 2

  // Create
  createTask: (
    userId: string,
    containerId: string,
    title: string,
    options?: {
      description?: string;
      parentTaskId?: string;
      priority?: 'low' | 'medium' | 'high';
      scheduledDate?: string;
      dueDate?: string;
      flashNote?: string;
    }
  ) => Promise<Task>;

  // Update
  updateTaskTitle: (taskId: string, title: string) => Promise<void>;
  updateTaskDescription: (taskId: string, description: string | null) => Promise<void>;
  updateTaskFlashNote: (taskId: string, flashNote: string | null) => Promise<void>;
  updateTaskScheduledDate: (taskId: string, scheduledDate: string | null) => Promise<void>;

  // Execute
  completeTask: (taskId: string) => Promise<void>;
  abandonTask: (taskId: string) => Promise<void>;
  skipTask: (taskId: string) => Promise<void>;    // Phase 4C
  moveTask: (taskId: string) => Promise<void>;    // Phase 4C

  // Utilities
  clearTasks: () => void;
  setError: (error: string | null) => void;
}

// Small helper so every mutation patches allTasks the same way, in one line,
// instead of repeating the map-by-id logic five times.
function patchAllTasks(allTasks: Task[], updated: Task): Task[] {
  return allTasks.map((t) => (t.id === updated.id ? updated : t));
}

export const useTaskStore = create<TaskStoreState>((set) => ({
  tasks: [],
  allTasks: [],
  loading: false,
  error: null,

  // ── Load ──────────────────────────────────────────────────────────────────

  loadTasksForContainer: async (containerId) => {
    set({ loading: true, error: null });
    try {
      const tasks = await taskRepository.getTasksForContainer(containerId);
      set({ tasks, loading: false });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Failed to load tasks', loading: false });
    }
  },

  loadTasksForDate: async (userId, date) => {
    set({ loading: true, error: null });
    try {
      const tasks = await taskRepository.getTasksForDate(userId, date);
      set({ tasks, loading: false });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Failed to load tasks', loading: false });
    }
  },

  loadSubtasks: async (parentTaskId) => {
    set({ loading: true, error: null });
    try {
      const subtasks = await taskRepository.getSubtasksForTask(parentTaskId);
      set((state) => ({ tasks: [...state.tasks, ...subtasks], loading: false }));
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Failed to load subtasks', loading: false });
    }
  },

  // Phase 4C: loads all active top-level tasks — this is what the Home deck shows
  loadDeckForUser: async (userId) => {
    set({ loading: true, error: null });
    try {
      const tasks = await taskRepository.getActiveTasksForUser(userId);
      set({ tasks, loading: false });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Failed to load deck', loading: false });
    }
  },

  // BTS 2: loads EVERY task for the user, once. Deck filtering and container
  // counts are both derived from this in the components that consume it —
  // no separate query paths, so they can't drift apart.
  loadAllTasksForUser: async (userId) => {
    set({ error: null });
    try {
      const allTasks = await taskRepository.getAllTasksForUser(userId);
      set({ allTasks });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Failed to load tasks' });
    }
  },

  // ── Create ────────────────────────────────────────────────────────────────

  createTask: async (userId, containerId, title, options) => {
    set({ loading: true, error: null });
    try {
      const newTask = await taskRepository.createTask(userId, containerId, title, options);
      set((state) => ({
        tasks: [...state.tasks, newTask],
        allTasks: [...state.allTasks, newTask],
        loading: false,
      }));
      return newTask;
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Failed to create task', loading: false });
      throw error;
    }
  },

  // ── Update ────────────────────────────────────────────────────────────────

  updateTaskTitle: async (taskId, title) => {
    set({ loading: true, error: null });
    try {
      const updated = await taskRepository.updateTaskTitle(taskId, title);
      set((state) => ({
        tasks: state.tasks.map(t => t.id === taskId ? updated : t),
        allTasks: patchAllTasks(state.allTasks, updated),
        loading: false,
      }));
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Failed to update task', loading: false });
      throw error;
    }
  },

  updateTaskDescription: async (taskId, description) => {
    set({ loading: true, error: null });
    try {
      const updated = await taskRepository.updateTaskDescription(taskId, description);
      set((state) => ({
        tasks: state.tasks.map(t => t.id === taskId ? updated : t),
        allTasks: patchAllTasks(state.allTasks, updated),
        loading: false,
      }));
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Failed to update description', loading: false });
      throw error;
    }
  },

  updateTaskFlashNote: async (taskId, flashNote) => {
    set({ loading: true, error: null });
    try {
      const updated = await taskRepository.updateTaskFlashNote(taskId, flashNote);
      set((state) => ({
        tasks: state.tasks.map(t => t.id === taskId ? updated : t),
        allTasks: patchAllTasks(state.allTasks, updated),
        loading: false,
      }));
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Failed to update flash note', loading: false });
      throw error;
    }
  },

  updateTaskScheduledDate: async (taskId, scheduledDate) => {
    set({ loading: true, error: null });
    try {
      const updated = await taskRepository.updateTaskScheduledDate(taskId, scheduledDate);
      set((state) => ({
        tasks: state.tasks.map(t => t.id === taskId ? updated : t),
        allTasks: patchAllTasks(state.allTasks, updated),
        loading: false,
      }));
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Failed to reschedule task', loading: false });
      throw error;
    }
  },

  // ── Execute ───────────────────────────────────────────────────────────────

  completeTask: async (taskId) => {
    set({ loading: true, error: null });
    try {
      const updated = await taskRepository.completeTask(taskId);
      set((state) => ({
        tasks: state.tasks.map(t => t.id === taskId ? updated : t),
        allTasks: patchAllTasks(state.allTasks, updated),
        loading: false,
      }));
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Failed to complete task', loading: false });
      throw error;
    }
  },

  abandonTask: async (taskId) => {
    set({ loading: true, error: null });
    try {
      const updated = await taskRepository.abandonTask(taskId);
      set((state) => ({
        tasks: state.tasks.map(t => t.id === taskId ? updated : t),
        allTasks: patchAllTasks(state.allTasks, updated),
        loading: false,
      }));
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Failed to abandon task', loading: false });
      throw error;
    }
  },

  // Phase 4C: Skip — increments counter, task stays active
  // Threshold check (25–30 skips → "Continue or Hold?") is Phase 5
  skipTask: async (taskId) => {
    set({ error: null });
    try {
      const updated = await taskRepository.incrementSkipCount(taskId);
      set((state) => ({
        tasks: state.tasks.map(t => t.id === taskId ? updated : t),
        allTasks: patchAllTasks(state.allTasks, updated),
      }));
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Failed to skip task' });
      throw error;
    }
  },

  // Phase 4C: Move — sets scheduledDate to tomorrow, increments moveCount
  // Full date picker UI is Phase 5
  moveTask: async (taskId) => {
    set({ error: null });
    try {
      const updated = await taskRepository.moveTaskToTomorrow(taskId);
      set((state) => ({
        tasks: state.tasks.map(t => t.id === taskId ? updated : t),
        allTasks: patchAllTasks(state.allTasks, updated),
      }));
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Failed to move task' });
      throw error;
    }
  },

  // ── Utilities ─────────────────────────────────────────────────────────────

  clearTasks: () => set({ tasks: [], error: null }),
  setError: (error) => set({ error }),
}));
