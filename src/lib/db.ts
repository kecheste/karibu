import Database from "@tauri-apps/plugin-sql";

let db: Database | null = null;

export async function getDb() {
  if (db) return db;
  db = await Database.load("sqlite:karibu.db");
  return db;
}

export async function initializeDb() {
  const database = await getDb();
  // Migrations are handled automatically if the plugin is configured, 
  // but we can also manually run setup if needed.
  console.log("Database initialized");
  return database;
}
