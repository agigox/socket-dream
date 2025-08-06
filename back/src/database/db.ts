// src/database/db.ts
import Database, { Database as DatabaseType } from 'better-sqlite3';
import path from 'path';

const dbPath = path.resolve(__dirname, 'database.sqlite');

let dbInstance: DatabaseType | null = null;

export function getDb(): DatabaseType {
  if (!dbInstance) {
    dbInstance = new Database(dbPath);

    // === Création de la table users si elle n'existe pas ===
    dbInstance
      .prepare(
        `
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        firstname TEXT NOT NULL,
        lastname TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT DEFAULT NULL,
        creation_date TEXT NOT NULL,
        isActive BOOLEAN DEFAULT FALSE 
      );
    `,
      )
      .run();

    // === Création de la table password_resets si elle n'existe pas ===
    dbInstance
      .prepare(
        `
      CREATE TABLE IF NOT EXISTS password_resets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT NOT NULL,
        token TEXT UNIQUE NOT NULL,
        expires_at TEXT NOT NULL
      );
    `,
      )
      .run();

    // === Création de la table game_state pour la persistance ===
    dbInstance
      .prepare(
        `
      CREATE TABLE IF NOT EXISTS game_state (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        game_data TEXT NOT NULL,
        last_updated TEXT NOT NULL,
        environment TEXT DEFAULT 'development'
      );
    `,
      )
      .run();

    // === Création de la table session_state pour la persistance des sessions ===
    dbInstance
      .prepare(
        `
      CREATE TABLE IF NOT EXISTS session_state (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_data TEXT NOT NULL,
        last_updated TEXT NOT NULL,
        environment TEXT DEFAULT 'development'
      );
    `,
      )
      .run();
  }
  return dbInstance;
}
