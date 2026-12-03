// src/stores/goalStore.ts
// Goal Store — Meaning Layer
// State: goals + loading + error
// Actions: CRUD + state transitions + task linking

import { create } from 'zustand';
import type { Goal } from '@db/types';
import * as goalRepository from '@repositories/goalRepository';

interface GoalStoreState {
  // State
  goals: Goal[];
  loading: boolean;
  error: string | null;

  // Actions: Load
  loadGoalsForUser: (userId: string, stateFilter?: Goal['state']) => Promise<void>;
  loadGoalsByTargetDate: (userId: string, targetDate: string) => Promise<void>;
  loadGoalsWithinDateRange: (userId: string, startDate: string, endDate: string) => Promise<void>;

  // Actions: Create
  createGoal: (
    userId: string,
    title: string,
    options?: {
      description?: string;
      targetDate?: string;
    }
  ) => Promise<Goal>;

  // Actions: Update
  updateGoalTitle: (goalId: string, title: string) => Promise<void>;
  updateGoalDescription: (goalId: string, description: string | null) => Promise<void>;
  updateGoalTargetDate: (goalId: string, targetDate: string | null) => Promise<void>;

  // Actions: State Transitions
  activateGoal: (goalId: string) => Promise<void>;
  pauseGoal: (goalId: string) => Promise<void>;
  completeGoal: (goalId: string) => Promise<void>;
  abandonGoal: (goalId: string) => Promise<void>;

  // Actions: Task-Goal Linking
  linkTaskToGoal: (taskId: string, goalId: string) => Promise<void>;
  unlinkTaskFromGoal: (taskId: string, goalId: string) => Promise<void>;
  getTasksForGoal: (goalId: string) => Promise<string[]>;

  // Utilities
  clearGoals: () => void;
  setError: (error: string | null) => void;
}

export const useGoalStore = create<GoalStoreState>((set) => ({
  // Initial state
  goals: [],
  loading: false,
  error: null,

  // Load goals for user
  loadGoalsForUser: async (userId, stateFilter) => {
    set({ loading: true, error: null });
    try {
      const goals = await goalRepository.getGoalsForUser(userId, stateFilter);
      set({ goals, loading: false });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to load goals';
      set({ error: msg, loading: false });
    }
  },

  // Load goals by target date
  loadGoalsByTargetDate: async (userId, targetDate) => {
    set({ loading: true, error: null });
    try {
      const goals = await goalRepository.getGoalsByTargetDate(userId, targetDate);
      set({ goals, loading: false });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to load goals';
      set({ error: msg, loading: false });
    }
  },

  // Load goals within date range
  loadGoalsWithinDateRange: async (userId, startDate, endDate) => {
    set({ loading: true, error: null });
    try {
      const goals = await goalRepository.getGoalsWithinDateRange(userId, startDate, endDate);
      set({ goals, loading: false });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to load goals';
      set({ error: msg, loading: false });
    }
  },

  // Create goal
  createGoal: async (userId, title, options) => {
    set({ loading: true, error: null });
    try {
      const newGoal = await goalRepository.createGoal(userId, title, options);
      set((state) => ({
        goals: [...state.goals, newGoal],
        loading: false,
      }));
      return newGoal;
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to create goal';
      set({ error: msg, loading: false });
      throw error;
    }
  },

  // Update goal title
  updateGoalTitle: async (goalId, title) => {
    set({ loading: true, error: null });
    try {
      const updated = await goalRepository.updateGoalTitle(goalId, title);
      set((state) => ({
        goals: state.goals.map((g) => (g.id === goalId ? updated : g)),
        loading: false,
      }));
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to update goal';
      set({ error: msg, loading: false });
      throw error;
    }
  },

  // Update goal description
  updateGoalDescription: async (goalId, description) => {
    set({ loading: true, error: null });
    try {
      const updated = await goalRepository.updateGoalDescription(goalId, description);
      set((state) => ({
        goals: state.goals.map((g) => (g.id === goalId ? updated : g)),
        loading: false,
      }));
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to update goal';
      set({ error: msg, loading: false });
      throw error;
    }
  },

  // Update goal target date
  updateGoalTargetDate: async (goalId, targetDate) => {
    set({ loading: true, error: null });
    try {
      const updated = await goalRepository.updateGoalTargetDate(goalId, targetDate);
      set((state) => ({
        goals: state.goals.map((g) => (g.id === goalId ? updated : g)),
        loading: false,
      }));
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to update goal';
      set({ error: msg, loading: false });
      throw error;
    }
  },

  // Activate goal
  activateGoal: async (goalId) => {
    set({ loading: true, error: null });
    try {
      const updated = await goalRepository.updateGoalState(goalId, 'active');
      set((state) => ({
        goals: state.goals.map((g) => (g.id === goalId ? updated : g)),
        loading: false,
      }));
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to activate goal';
      set({ error: msg, loading: false });
      throw error;
    }
  },

  // Pause goal
  pauseGoal: async (goalId) => {
    set({ loading: true, error: null });
    try {
      const updated = await goalRepository.updateGoalState(goalId, 'paused');
      set((state) => ({
        goals: state.goals.map((g) => (g.id === goalId ? updated : g)),
        loading: false,
      }));
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to pause goal';
      set({ error: msg, loading: false });
      throw error;
    }
  },

  // Complete goal
  completeGoal: async (goalId) => {
    set({ loading: true, error: null });
    try {
      const updated = await goalRepository.updateGoalState(goalId, 'completed');
      set((state) => ({
        goals: state.goals.map((g) => (g.id === goalId ? updated : g)),
        loading: false,
      }));
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to complete goal';
      set({ error: msg, loading: false });
      throw error;
    }
  },

  // Abandon goal
  abandonGoal: async (goalId) => {
    set({ loading: true, error: null });
    try {
      const updated = await goalRepository.updateGoalState(goalId, 'abandoned');
      set((state) => ({
        goals: state.goals.map((g) => (g.id === goalId ? updated : g)),
        loading: false,
      }));
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to abandon goal';
      set({ error: msg, loading: false });
      throw error;
    }
  },

  // Link task to goal
  linkTaskToGoal: async (taskId, goalId) => {
    set({ error: null });
    try {
      await goalRepository.linkTaskToGoal(taskId, goalId);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to link task';
      set({ error: msg });
      throw error;
    }
  },

  // Unlink task from goal
  unlinkTaskFromGoal: async (taskId, goalId) => {
    set({ error: null });
    try {
      await goalRepository.unlinkTaskFromGoal(taskId, goalId);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to unlink task';
      set({ error: msg });
      throw error;
    }
  },

  // Get tasks for goal
  getTasksForGoal: async (goalId) => {
    try {
      return await goalRepository.getTasksForGoal(goalId);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to fetch tasks';
      set({ error: msg });
      throw error;
    }
  },

  // Clear goals
  clearGoals: () => {
    set({ goals: [], error: null });
  },

  // Set error
  setError: (error: string | null) => {
    set({ error });
  },
}));
