export const schemaStatements = [
  `CREATE TABLE IF NOT EXISTS upload_batches (
    id TEXT PRIMARY KEY,
    created_at TEXT NOT NULL,
    completed_at TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS photos (
    id TEXT PRIMARY KEY,
    upload_batch_id TEXT NOT NULL REFERENCES upload_batches(id),
    original_path TEXT NOT NULL UNIQUE,
    manifest_path TEXT NOT NULL UNIQUE,
    captured_at TEXT,
    width INTEGER NOT NULL,
    height INTEGER NOT NULL,
    rotation INTEGER NOT NULL DEFAULT 0 CHECK (rotation IN (0, 90, 180, 270)),
    status TEXT NOT NULL CHECK (status IN ('draft', 'published')),
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS photo_variants (
    photo_id TEXT NOT NULL REFERENCES photos(id) ON DELETE CASCADE,
    kind TEXT NOT NULL CHECK (kind IN ('thumb', 'medium', 'large')),
    path TEXT NOT NULL UNIQUE,
    width INTEGER NOT NULL,
    height INTEGER NOT NULL,
    PRIMARY KEY (photo_id, kind)
  )`,
  `CREATE TABLE IF NOT EXISTS tags (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL UNIQUE
  )`,
  `CREATE TABLE IF NOT EXISTS photo_tags (
    photo_id TEXT NOT NULL REFERENCES photos(id) ON DELETE CASCADE,
    tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
    PRIMARY KEY (photo_id, tag_id)
  )`,
  `CREATE INDEX IF NOT EXISTS idx_photos_status_captured_at ON photos(status, captured_at)`,
  `CREATE INDEX IF NOT EXISTS idx_photo_tags_tag_id_photo_id ON photo_tags(tag_id, photo_id)`,
  `CREATE TABLE IF NOT EXISTS articles (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    introduction TEXT NOT NULL DEFAULT '',
    theme_tag TEXT,
    manifest_path TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL CHECK (status IN ('draft', 'published')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS article_blocks (
    id TEXT PRIMARY KEY,
    article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    photo_id TEXT NOT NULL REFERENCES photos(id),
    title TEXT NOT NULL DEFAULT '',
    caption TEXT NOT NULL DEFAULT '',
    UNIQUE(article_id, position)
  )`,
  `CREATE INDEX IF NOT EXISTS idx_article_blocks_article_position ON article_blocks(article_id, position)`,
] as const;
