// src/db/index.ts
// Drizzle ORM client wired to expo-sqlite.
//
// expoDb is exported so migrate.ts can run raw CREATE TABLE statements
// on the same connection before any repository calls are made.

import { drizzle } from 'drizzle-orm/expo-sqlite';
import { expoDb } from './connection';
import * as schema from './schema';

export { expoDb };
export const db = drizzle(expoDb, { schema });
export { schema };
