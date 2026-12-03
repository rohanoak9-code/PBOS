// src/repositories/containerRepository.ts
// Container Repository — uses generateId() instead of uuid package

import { eq } from 'drizzle-orm';
import { generateId } from '../utils/id';
import { db } from '@db/index';
import { containers } from '@db/schema';
import type { Container } from '@db/types';

export async function getContainersForUser(userId: string): Promise<Container[]> {
  return await db.select().from(containers).where(eq(containers.userId, userId));
}

export async function getContainerById(containerId: string): Promise<Container | null> {
  const result = await db.select().from(containers).where(eq(containers.id, containerId)).limit(1);
  return result[0] ?? null;
}

export async function createContainer(
  userId: string, name: string,
  options?: { description?: string; color?: string; icon?: string }
): Promise<Container> {
  const now = new Date().toISOString();
  const newContainer: Container = {
    id: generateId(), userId, name,
    description: options?.description ?? null,
    color: options?.color ?? null,
    icon: options?.icon ?? null,
    createdAt: now, updatedAt: now,
  };
  await db.insert(containers).values(newContainer);
  return newContainer;
}

export async function updateContainerName(containerId: string, name: string): Promise<Container> {
  await db.update(containers).set({ name, updatedAt: new Date().toISOString() }).where(eq(containers.id, containerId));
  const c = await getContainerById(containerId);
  if (!c) throw new Error(`Container not found: ${containerId}`);
  return c;
}
