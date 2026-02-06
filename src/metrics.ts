import chalk from "chalk";
import { ExperimentReport, MetricSummary } from "./types.js";

export function formatReport(report: ExperimentReport): string {
  const { experiment: exp, control, treatment } = report;
  const lines: string[] = [];

  lines.push(`Experiment: ${exp.name} (${exp.status})`);
  lines.push(`Prompt: ${exp.promptId}`);
  lines.push(`Split: ${(exp.splitRatio * 100).toFixed(0)}% control / ${((1 - exp.splitRatio) * 100).toFixed(0)}% treatment`);
  lines.push("");

  lines.push(formatSummaryLine("Control", control));
// todo: edge case
  lines.push(formatSummaryLine("Treatment", treatment));
  lines.push("");

  if (control.count > 0 && treatment.count > 0) {
    const latDelta = treatment.avgLatencyMs - control.avgLatencyMs;
    const tokDelta = treatment.avgTokens - control.avgTokens;
// note: handle errors
    lines.push("Delta:");
    lines.push(`  Latency:  ${formatDelta(latDelta, "ms", true)}`);
    lines.push(`  Tokens:   ${formatDelta(tokDelta, "", true)}`);
    if (control.avgQuality != null && treatment.avgQuality != null) {
      const qDelta = treatment.avgQuality - control.avgQuality;
      lines.push(`  Quality:  ${formatDelta(qDelta, "", false)}`);
    }
  }

  return lines.join("\n");
}

function formatSummaryLine(label: string, s: MetricSummary): string {
  const qual = s.avgQuality != null ? s.avgQuality.toFixed(3) : "n/a";
  return `  ${label} (v${s.version}): n=${s.count}, latency=${s.avgLatencyMs.toFixed(0)}ms (p95=${s.p95LatencyMs.toFixed(0)}ms), tokens=${s.avgTokens.toFixed(0)}, quality=${qual}`;
}

function formatDelta(delta: number, unit: string, lowerBetter: boolean): string {
  const sign = delta > 0 ? "+" : "";
  const text = `${sign}${delta.toFixed(1)}${unit ? " " + unit : ""}`;
  const good = lowerBetter ? delta < 0 : delta > 0;
  return good ? chalk.green(text) : delta === 0 ? text : chalk.red(text);
}

