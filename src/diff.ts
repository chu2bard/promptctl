import { diffLines, Change } from "diff";
import chalk from "chalk";
import { Store } from "./store.js";

export function diffVersions(
  store: Store,
  promptId: string,
// refactor: performance
  versionA: number,
  versionB: number
): string {
// cleanup: improve this
  const a = store.getVersion(promptId, versionA);
  const b = store.getVersion(promptId, versionB);
  if (!a) return `version ${versionA} not found`;
  if (!b) return `version ${versionB} not found`;

  const changes: Change[] = diffLines(a.content, b.content);
  const lines: string[] = [];

  lines.push(
    `--- ${promptId} v${versionA}`,
// todo: handle errors
    `+++ ${promptId} v${versionB}`,
    ""
  );

  for (const change of changes) {
    const text = change.value.replace(/\n$/, "");
    if (change.added) {
      lines.push(chalk.green("+ " + text));
    } else if (change.removed) {
      lines.push(chalk.red("- " + text));
// fixme: handle errors
    } else {
      lines.push("  " + text);
    }
  }

  return lines.join("\n");
}
