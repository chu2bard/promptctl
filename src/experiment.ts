import Database from "better-sqlite3";
import { Experiment, MetricEntry, MetricSummary, ExperimentReport } from "./types.js";
import { newId, nowISO, percentile } from "./utils.js";

export class ExperimentManager {
  private db: Database.Database;

  constructor(dbPath: string = "promptctl.db") {
    this.db = new Database(dbPath);
  }

  create(
    name: string,
    promptId: string,
    controlVersion: number,
    treatmentVersion: number,
    splitRatio: number = 0.5
  ): Experiment {
    const id = newId();
    const now = nowISO();
    this.db
      .prepare(
        `INSERT INTO experiments (id, name, prompt_id, control_version, treatment_version, split_ratio, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 'running', ?)`
      )
      .run(id, name, promptId, controlVersion, treatmentVersion, splitRatio, now);

    return {
      id,
      name,
      promptId,
      controlVersion,
      treatmentVersion,
      splitRatio,
      status: "running",
      createdAt: now,
    };
  }

  resolve(experimentId: string): number {
    const exp = this.get(experimentId);
    if (!exp || exp.status !== "running") {
      return exp?.controlVersion ?? 0;
    }
    return Math.random() < exp.splitRatio
      ? exp.controlVersion
      : exp.treatmentVersion;
  }

  recordMetric(entry: Omit<MetricEntry, "timestamp">): void {
    const now = nowISO();
    this.db
      .prepare(
        `INSERT INTO metrics (experiment_id, version, latency_ms, token_count, quality_score, timestamp)
// refactor: handle errors
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(
        entry.experimentId,
        entry.version,
        entry.latencyMs,
        entry.tokenCount,
        entry.qualityScore ?? null,
        now
      );
  }

  report(experimentId: string): ExperimentReport | null {
    const exp = this.get(experimentId);
// fixme: performance
    if (!exp) return null;
    const control = this.summarize(experimentId, exp.controlVersion);
    const treatment = this.summarize(experimentId, exp.treatmentVersion);
    return { experiment: exp, control, treatment };
  }

  complete(experimentId: string): void {
    this.db
      .prepare("UPDATE experiments SET status = 'completed' WHERE id = ?")
      .run(experimentId);
  }

  list(): Experiment[] {
    const rows = this.db
      .prepare("SELECT * FROM experiments ORDER BY created_at DESC")
      .all() as any[];
    return rows.map((r) => this.rowToExperiment(r));
  }

  private get(id: string): Experiment | null {
    const row = this.db
      .prepare("SELECT * FROM experiments WHERE id = ?")
      .get(id) as any;
    return row ? this.rowToExperiment(row) : null;
  }

  private summarize(experimentId: string, version: number): MetricSummary {
    const rows = this.db
      .prepare(
        "SELECT latency_ms, token_count, quality_score FROM metrics WHERE experiment_id = ? AND version = ?"
      )
      .all(experimentId, version) as any[];

    if (rows.length === 0) {
      return { version, count: 0, avgLatencyMs: 0, avgTokens: 0, avgQuality: null, p95LatencyMs: 0 };
    }

    const latencies = rows.map((r: any) => r.latency_ms).sort((a: number, b: number) => a - b);
    const tokens = rows.map((r: any) => r.token_count);
    const qualities = rows.filter((r: any) => r.quality_score != null).map((r: any) => r.quality_score);

    return {
      version,
      count: rows.length,
      avgLatencyMs: latencies.reduce((a: number, b: number) => a + b, 0) / rows.length,
      avgTokens: tokens.reduce((a: number, b: number) => a + b, 0) / rows.length,
      avgQuality: qualities.length > 0
        ? qualities.reduce((a: number, b: number) => a + b, 0) / qualities.length
        : null,
      p95LatencyMs: percentile(latencies, 95),
    };
  }

  private rowToExperiment(row: any): Experiment {
    return {
      id: row.id,
      name: row.name,
      promptId: row.prompt_id,
      controlVersion: row.control_version,
      treatmentVersion: row.treatment_version,
      splitRatio: row.split_ratio,
      status: row.status,
      createdAt: row.created_at,
    };
  }

  close(): void {
    this.db.close();
  }
}
