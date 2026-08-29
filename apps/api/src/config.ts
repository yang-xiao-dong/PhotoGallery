import path from "node:path";

export interface AppConfig {
  dataDir: string;
  databasePath: string;
  originalsDir: string;
  derivativesDir: string;
  articlesDir: string;
}

export function createConfig(dataDir = process.env.PHOTO_GALLERY_DATA_DIR): AppConfig {
  const resolvedDataDir = path.resolve(dataDir ?? path.join(process.cwd(), "data"));

  return {
    dataDir: resolvedDataDir,
    databasePath: path.join(resolvedDataDir, "gallery.sqlite"),
    originalsDir: path.join(resolvedDataDir, "originals"),
    derivativesDir: path.join(resolvedDataDir, "derivatives"),
    articlesDir: path.join(resolvedDataDir, "articles"),
  };
}
