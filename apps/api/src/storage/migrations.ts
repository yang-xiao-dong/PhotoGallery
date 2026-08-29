import type { GalleryDatabase } from "./database.js";
import { schemaStatements } from "./schema.js";

export interface DatabaseMigration {
  id: string;
  name: string;
  apply: (database: GalleryDatabase) => void;
}

function hasColumn(database: GalleryDatabase, table: string, column: string): boolean {
  const columns = database.prepare(`PRAGMA table_info(${table})`).all() as unknown as { name: string }[];
  return columns.some((item) => item.name === column);
}

export const databaseMigrations: readonly DatabaseMigration[] = [
  {
    id: "0001",
    name: "initial-photo-gallery-schema",
    apply: (database) => {
      for (const statement of schemaStatements) database.exec(statement);
    },
  },
  {
    id: "0002",
    name: "add-photo-rotation",
    apply: (database) => {
      if (!hasColumn(database, "photos", "rotation")) {
        database.exec("ALTER TABLE photos ADD COLUMN rotation INTEGER NOT NULL DEFAULT 0 CHECK (rotation IN (0, 90, 180, 270))");
      }
    },
  },
];

export function applyMigrations(database: GalleryDatabase): void {
  database.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    applied_at TEXT NOT NULL
  )`);
  const applied = new Set((database.prepare("SELECT id FROM schema_migrations").all() as unknown as { id: string }[]).map(({ id }) => id));

  for (const migration of databaseMigrations) {
    if (applied.has(migration.id)) continue;
    database.exec("BEGIN IMMEDIATE");
    try {
      migration.apply(database);
      database.prepare("INSERT INTO schema_migrations (id, name, applied_at) VALUES (?, ?, ?)").run(migration.id, migration.name, new Date().toISOString());
      database.exec("COMMIT");
    } catch (error) {
      database.exec("ROLLBACK");
      throw error;
    }
  }
}
