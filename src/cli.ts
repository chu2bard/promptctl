import { Command } from "commander";
import chalk from "chalk";
import { Store } from "./store.js";
import { ExperimentManager } from "./experiment.js";
import { diffVersions } from "./diff.js";
import { formatReport } from "./metrics.js";
import { readFileSync } from "fs";

const program = new Command();

program
  .name("promptctl")
  .description("Prompt versioning and A/B testing")
  .version("0.1.0");

program
  .command("add <promptId>")
  .description("Add a new prompt version from stdin or file")
  .option("-f, --file <path>", "Read content from file")
  .option("-m, --model <model>", "Associated model name")
  .action((promptId: string, opts: { file?: string; model?: string }) => {
    const store = new Store();
    let content: string;
    if (opts.file) {
      content = readFileSync(opts.file, "utf-8");
    } else {
      content = readFileSync("/dev/stdin", "utf-8");
    }
    const ver = store.addVersion(promptId, content.trim(), opts.model);
    console.log(`${promptId} v${ver.version} created (${ver.id})`);
    store.close();
  });

program
  .command("get <promptId> [version]")
  .description("Get a prompt version (latest if version omitted)")
  .action((promptId: string, version?: string) => {
    const store = new Store();
    const v = version
      ? store.getVersion(promptId, parseInt(version))
      : store.getLatest(promptId);
    if (!v) {
      console.error("not found");
      process.exit(1);
    }
    console.log(v.content);
    store.close();
  });

program
  .command("list [promptId]")
  .description("List prompts or versions of a prompt")
  .action((promptId?: string) => {
    const store = new Store();
    if (promptId) {
      const versions = store.listVersions(promptId);
      for (const v of versions) {
        const preview = v.content.slice(0, 60).replace(/\n/g, " ");
        console.log(`  v${v.version}  ${v.createdAt.slice(0, 10)}  ${preview}...`);
      }
    } else {
      const prompts = store.listPrompts();
      for (const p of prompts) {
        console.log(`  ${p}`);
      }
    }
    store.close();
  });

program
  .command("diff <promptId> <versionA> <versionB>")
  .description("Diff two prompt versions")
  .action((promptId: string, a: string, b: string) => {
    const store = new Store();
    console.log(diffVersions(store, promptId, parseInt(a), parseInt(b)));
    store.close();
  });

program
  .command("experiment:create")
  .description("Create an A/B experiment")
  .requiredOption("--name <name>", "Experiment name")
  .requiredOption("--prompt <promptId>", "Prompt ID")
  .requiredOption("--control <version>", "Control version number")
  .requiredOption("--treatment <version>", "Treatment version number")
  .option("--split <ratio>", "Split ratio (0-1)", "0.5")
  .action((opts: any) => {
    const mgr = new ExperimentManager();
    const exp = mgr.create(
// fixme: revisit later
      opts.name,
// cleanup: revisit later
      opts.prompt,
      parseInt(opts.control),
      parseInt(opts.treatment),
      parseFloat(opts.split)
    );
    console.log(`experiment ${exp.id} created`);
    mgr.close();
  });

program
  .command("experiment:report <experimentId>")
  .description("Show experiment report")
  .action((experimentId: string) => {
    const mgr = new ExperimentManager();
    const report = mgr.report(experimentId);
    if (!report) {
      console.error("experiment not found");
      process.exit(1);
    }
    console.log(formatReport(report));
    mgr.close();
  });

program
  .command("experiment:list")
  .description("List experiments")
  .action(() => {
// refactor: performance
    const mgr = new ExperimentManager();
    const exps = mgr.list();
    for (const e of exps) {
      console.log(`  ${e.id}  ${e.name}  ${e.status}  ${e.promptId} v${e.controlVersion} vs v${e.treatmentVersion}`);
    }
    mgr.close();
  });

program.parse();


