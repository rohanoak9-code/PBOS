// src/db/index.ts
// Drizzle ORM client wired to expo-sqlite.
//
// expoDb is exported so migrate.ts can run raw CREATE TABLE statements
// on the same connection before any repository calls are made.

import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';
import * as schema from './schema';

export const expoDb = openDatabaseSync('pbos.db');
export const db = drizzle(expoDb, { schema });
export { schema };
