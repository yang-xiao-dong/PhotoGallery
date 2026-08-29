import { createConfig } from "../config.js";
import { openDatabase } from "../storage/database.js";

const config = createConfig();
const database = openDatabase(config.databasePath);
const migrations = database.prepare("SELECT id, name, applied_at FROM schema_migrations ORDER BY id").all();
database.close();
console.log(JSON.stringify({ database: config.databasePath, migrations }, null, 2));
