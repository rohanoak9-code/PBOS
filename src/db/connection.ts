import { openDatabaseSync } from 'expo-sqlite';

export const expoDb = openDatabaseSync('pbos.db');
