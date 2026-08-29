import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { applyMigrations } from "./migrations.js";

export type GalleryDatabase = DatabaseSync;

export function openDatabase(databasePath: string): GalleryDatabase {
  fs.mkdirSync(path.dirname(databasePath), { recursive: true });
  const database = new DatabaseSync(databasePath, {
    enableForeignKeyConstraints: true,
  });
  database.exec("PRAGMA journal_mode = WAL");

  applyMigrations(database);

  database.exec("PRAGMA optimize");
  return database;
}

export function synchronizePhotoDisplayDimensions(database: GalleryDatabase): void {
  database.prepare(
    `UPDATE photos
     SET width = (SELECT width FROM photo_variants WHERE photo_id = photos.id AND kind = 'medium'),
         height = (SELECT height FROM photo_variants WHERE photo_id = photos.id AND kind = 'medium')
     WHERE EXISTS (
       SELECT 1 FROM photo_variants WHERE photo_id = photos.id AND kind = 'medium'
     )
     AND (width != (SELECT width FROM photo_variants WHERE photo_id = photos.id AND kind = 'medium')
       OR height != (SELECT height FROM photo_variants WHERE photo_id = photos.id AND kind = 'medium'))`,
  ).run();
}
