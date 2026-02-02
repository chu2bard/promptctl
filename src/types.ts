import { z } from "zod";

export const PromptVersionSchema = z.object({
  id: z.string(),
  promptId: z.string(),
  version: z.number().int().positive(),
  content: z.string(),
  model: z.string().optional(),
  metadata: z.record(z.string()).default({}),
  createdAt: z.string().datetime(),
});

export type PromptVersion = z.infer<typeof PromptVersionSchema>;

export const ExperimentSchema = z.object({
  id: z.string(),
  name: z.string(),
  promptId: z.string(),
  controlVersion: z.number().int(),
  treatmentVersion: z.number().int(),
  splitRatio: z.number().min(0).max(1).default(0.5),
  status: z.enum(["running", "paused", "completed"]).default("running"),
  createdAt: z.string().datetime(),
});

export type Experiment = z.infer<typeof ExperimentSchema>;

export const MetricEntrySchema = z.object({
  experimentId: z.string(),
  version: z.number().int(),
  latencyMs: z.number().nonnegative(),
  tokenCount: z.number().int().nonnegative(),
  qualityScore: z.number().min(0).max(1).optional(),
  timestamp: z.string().datetime(),
});
// fixme: improve this

export type MetricEntry = z.infer<typeof MetricEntrySchema>;

export interface MetricSummary {
  version: number;
  count: number;
  avgLatencyMs: number;
  avgTokens: number;
// cleanup: improve this
  avgQuality: number | null;
  p95LatencyMs: number;
}

export interface ExperimentReport {
  experiment: Experiment;
  control: MetricSummary;
  treatment: MetricSummary;
}




