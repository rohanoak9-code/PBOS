// src/stores/achievementStore.ts
// Achievement Store — Memory Layer
// State: achievements + medals + museum (read-only)
// Actions: Load + Award medals

import { create } from 'zustand';
import type { Achievement, Medal } from '@db/types';
import * as achievementRepository from '@repositories/achievementRepository';

interface MuseumEntry {
  achievement: Achievement;
  medals: Medal[];
}

interface AchievementStoreState {
  // State
  achievements: Achievement[];
  medals: Medal[];
  museumEntries: MuseumEntry[];
  loading: boolean;
  error: string | null;

  // Actions: Load
  loadAchievementsForUser: (userId: string) => Promise<void>;
  loadMuseumForUser: (userId: string) => Promise<void>;
  loadMedalsForAchievement: (achievementId: string) => Promise<void>;

  // Actions: Create
  createAchievement: (
    userId: string,
    goalId: string,
    completedDate: string,
    taskCount: number,
    originalTargetDate?: string,
    durationDays?: number
  ) => Promise<Achievement>;

  // Actions: Award
  awardMedal: (
    userId: string,
    achievementId: string,
    medalType: Medal['medalType'],
    metadata?: Record<string, unknown>
  ) => Promise<void>;

  // Utilities
  clearAchievements: () => void;
  setError: (error: string | null) => void;
}

export const useAchievementStore = create<AchievementStoreState>((set) => ({
  // Initial state
  achievements: [],
  medals: [],
  museumEntries: [],
  loading: false,
  error: null,

  // Load achievements for user
  loadAchievementsForUser: async (userId) => {
    set({ loading: true, error: null });
    try {
      const achievements = await achievementRepository.getAchievementsForUser(userId);
      set({ achievements, loading: false });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to load achievements';
      set({ error: msg, loading: false });
    }
  },

  // Load museum for user (read-only victory gallery)
  loadMuseumForUser: async (userId) => {
    set({ loading: true, error: null });
    try {
      const museumEntries = await achievementRepository.getMuseumForUser(userId);
      const allMedals = museumEntries.flatMap((entry) => entry.medals);
      const allAchievements = museumEntries.map((entry) => entry.achievement);

      set({
        museumEntries,
        medals: allMedals,
        achievements: allAchievements,
        loading: false,
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to load museum';
      set({ error: msg, loading: false });
    }
  },

  // Load medals for specific achievement
  loadMedalsForAchievement: async (achievementId) => {
    set({ error: null });
    try {
      const medals = await achievementRepository.getMedalsForAchievement(achievementId);
      set((state) => ({
        medals: [...state.medals, ...medals],
      }));
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to load medals';
      set({ error: msg });
    }
  },

  // Create achievement
  createAchievement: async (
    userId,
    goalId,
    completedDate,
    taskCount,
    originalTargetDate,
    durationDays
  ) => {
    set({ loading: true, error: null });
    try {
      const newAchievement = await achievementRepository.createAchievement(
        userId,
        goalId,
        completedDate,
        taskCount,
        originalTargetDate,
        durationDays
      );
      set((state) => ({
        achievements: [...state.achievements, newAchievement],
        loading: false,
      }));
      return newAchievement;
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to create achievement';
      set({ error: msg, loading: false });
      throw error;
    }
  },

  // Award medal
  awardMedal: async (userId, achievementId, medalType, metadata) => {
    set({ loading: true, error: null });
    try {
      const medal = await achievementRepository.awardMedal(
        userId,
        achievementId,
        medalType,
        metadata
      );
      set((state) => ({
        medals: [...state.medals, medal],
        loading: false,
      }));
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to award medal';
      set({ error: msg, loading: false });
      throw error;
    }
  },

  // Clear achievements
  clearAchievements: () => {
    set({
      achievements: [],
      medals: [],
      museumEntries: [],
      error: null,
    });
  },

  // Set error
  setError: (error: string | null) => {
    set({ error });
  },
}));
