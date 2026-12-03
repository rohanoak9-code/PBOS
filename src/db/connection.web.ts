import type { SQLiteDatabase } from 'expo-sqlite';

declare global {
  interface Window {
    pbosDatabase?: SQLiteDatabase;
    pbosOpening?: Promise<SQLiteDatabase>;
  }
}

// The web entry finishes opening SQLite before loading the app.
export const expoDb = window.pbosDatabase!;
