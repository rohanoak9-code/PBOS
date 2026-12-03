// src/utils/id.ts
// Zero-dependency UUID v4 generator.
// Uses Math.random — no crypto API required, works in all Hermes/RN environments.
// Suitable for local SQLite IDs in development and testing.

export function generateId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
