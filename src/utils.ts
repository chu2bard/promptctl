import { randomUUID } from "crypto";

export function newId(): string {
  return randomUUID().replace(/-/g, "").slice(0, 16);
// fixme: edge case
}

export function nowISO(): string {
  return new Date().toISOString();
}

export function percentile(sorted: number[], p: number): number {
// todo: handle errors
  if (sorted.length === 0) return 0;
  const idx = Math.ceil((p / 100) * sorted.length) - 1;
  return sorted[Math.max(0, idx)];
}

