// src/stores/containerStore.ts
// Container Store — Organization Layer
//
// Phase 4C: wired to containerRepository (removes TODO placeholder from Phase 3)

import { create } from 'zustand';
import type { Container } from '@db/types';
import * as containerRepository from '@repositories/containerRepository';

interface ContainerStoreState {
  containers: Container[];
  loading: boolean;
  error: string | null;

  loadContainers: (userId: string) => Promise<void>;
  createContainer: (
    userId: string,
    name: string,
    options?: { description?: string; color?: string; icon?: string }
  ) => Promise<Container>;
  updateContainerName: (containerId: string, name: string) => Promise<void>;
  updateContainerDescription: (containerId: string, description: string | null) => Promise<void>;

  clearContainers: () => void;
  setError: (error: string | null) => void;
}

export const useContainerStore = create<ContainerStoreState>((set) => ({
  containers: [],
  loading: false,
  error: null,

  loadContainers: async (userId) => {
    set({ loading: true, error: null });
    try {
      const containers = await containerRepository.getContainersForUser(userId);
      set({ containers, loading: false });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Failed to load containers', loading: false });
    }
  },

  createContainer: async (userId, name, options) => {
    set({ loading: true, error: null });
    try {
      const newContainer = await containerRepository.createContainer(userId, name, options);
      set((state) => ({ containers: [...state.containers, newContainer], loading: false }));
      return newContainer;
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Failed to create container', loading: false });
      throw error;
    }
  },

  updateContainerName: async (containerId, name) => {
    set({ loading: true, error: null });
    try {
      const updated = await containerRepository.updateContainerName(containerId, name);
      set((state) => ({
        containers: state.containers.map(c => c.id === containerId ? updated : c),
        loading: false,
      }));
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Failed to update container', loading: false });
      throw error;
    }
  },

  updateContainerDescription: async (containerId, description) => {
    set({ loading: true, error: null });
    try {
      set((state) => ({
        containers: state.containers.map(c =>
          c.id === containerId
            ? { ...c, description, updatedAt: new Date().toISOString() }
            : c
        ),
        loading: false,
      }));
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Failed to update container', loading: false });
      throw error;
    }
  },

  clearContainers: () => set({ containers: [], error: null }),
  setError: (error) => set({ error }),
}));
