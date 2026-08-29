import fs from "node:fs/promises";
import path from "node:path";
import { createConfig } from "../config.js";

const config = createConfig();
const backupRoot = path.resolve(process.env.PHOTO_GALLERY_BACKUP_DIR ?? path.join(config.dataDir, "..", "backups"));
const relativeBackupRoot = path.relative(config.dataDir, backupRoot);
if (relativeBackupRoot === "" || (!relativeBackupRoot.startsWith("..") && !path.isAbsolute(relativeBackupRoot))) {
  throw new Error("Backup directory must not be inside the live data directory.");
}

const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
const destination = path.join(backupRoot, `photo-gallery-${timestamp}`);
await fs.mkdir(backupRoot, { recursive: true });
await fs.cp(config.dataDir, destination, { recursive: true, errorOnExist: true });
console.log(JSON.stringify({ source: config.dataDir, backup: destination }, null, 2));
