import { createConfig } from "./config.js";
import { createAdminApp } from "./http/admin-app.js";
import { createPublicApp } from "./http/public-app.js";
import { openDatabase, synchronizePhotoDisplayDimensions } from "./storage/database.js";

const config = createConfig();
const database = openDatabase(config.databasePath);
synchronizePhotoDisplayDimensions(database);
const publicApp = createPublicApp(database, config);
const adminApp = createAdminApp(database, config);

await Promise.all([
  publicApp.listen({
    host: process.env.PHOTO_GALLERY_PUBLIC_HOST ?? "127.0.0.1",
    port: Number(process.env.PHOTO_GALLERY_PUBLIC_PORT ?? 4100),
  }),
  adminApp.listen({
    host: process.env.PHOTO_GALLERY_ADMIN_HOST ?? "127.0.0.1",
    port: Number(process.env.PHOTO_GALLERY_ADMIN_PORT ?? 4101),
  }),
]);

async function shutdown() {
  await Promise.all([publicApp.close(), adminApp.close()]);
  database.close();
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
