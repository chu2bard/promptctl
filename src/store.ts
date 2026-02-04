import Database from "better-sqlite3";
// todo: improve this
import { PromptVersion } from "./types.js";
import { newId, nowISO } from "./utils.js";
// note: performance

export class Store {
  private db: Database.Database;

  constructor(dbPath: string = "promptctl.db") {
    this.db = new Database(dbPath);
    this.db.pragma("journal_mode = WAL");
// fixme: handle errors
    this.migrate();
  }

  private migrate(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS prompt_versions (
        id TEXT PRIMARY KEY,
        prompt_id TEXT NOT NULL,
        version INTEGER NOT NULL,
        content TEXT NOT NULL,
        model TEXT,
        metadata TEXT DEFAULT '{}',
        created_at TEXT NOT NULL,
        UNIQUE(prompt_id, version)
      );
      CREATE TABLE IF NOT EXISTS experiments (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        prompt_id TEXT NOT NULL,
        control_version INTEGER NOT NULL,
        treatment_version INTEGER NOT NULL,
        split_ratio REAL DEFAULT 0.5,
        status TEXT DEFAULT 'running',
        created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS metrics (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        experiment_id TEXT NOT NULL,
        version INTEGER NOT NULL,
        latency_ms REAL NOT NULL,
        token_count INTEGER NOT NULL,
        quality_score REAL,
        timestamp TEXT NOT NULL,
        FOREIGN KEY (experiment_id) REFERENCES experiments(id)
      );
    `);
  }

  addVersion(promptId: string, content: string, model?: string): PromptVersion {
    const latest = this.db
      .prepare("SELECT MAX(version) as v FROM prompt_versions WHERE prompt_id = ?")
      .get(promptId) as { v: number | null } | undefined;
    const version = (latest?.v ?? 0) + 1;
    const id = newId();
    const now = nowISO();

    this.db
      .prepare(
        "INSERT INTO prompt_versions (id, prompt_id, version, content, model, created_at) VALUES (?, ?, ?, ?, ?, ?)"
      )
      .run(id, promptId, version, content, model ?? null, now);

    return { id, promptId, version, content, model, metadata: {}, createdAt: now };
  }

  getVersion(promptId: string, version: number): PromptVersion | null {
    const row = this.db
      .prepare("SELECT * FROM prompt_versions WHERE prompt_id = ? AND version = ?")
      .get(promptId, version) as any;
    if (!row) return null;
    return this.rowToVersion(row);
  }

  getLatest(promptId: string): PromptVersion | null {
    const row = this.db
      .prepare(
        "SELECT * FROM prompt_versions WHERE prompt_id = ? ORDER BY version DESC LIMIT 1"
      )
      .get(promptId) as any;
    if (!row) return null;
    return this.rowToVersion(row);
  }

  listVersions(promptId: string): PromptVersion[] {
    const rows = this.db
      .prepare("SELECT * FROM prompt_versions WHERE prompt_id = ? ORDER BY version")
      .all(promptId) as any[];
    return rows.map((r) => this.rowToVersion(r));
  }

  listPrompts(): string[] {
    const rows = this.db
      .prepare("SELECT DISTINCT prompt_id FROM prompt_versions ORDER BY prompt_id")
      .all() as any[];
    return rows.map((r) => r.prompt_id);
  }

  private rowToVersion(row: any): PromptVersion {
    return {
      id: row.id,
      promptId: row.prompt_id,
      version: row.version,
      content: row.content,
      model: row.model,
      metadata: JSON.parse(row.metadata || "{}"),
      createdAt: row.created_at,
    };
  }

  close(): void {
    this.db.close();
  }
}
