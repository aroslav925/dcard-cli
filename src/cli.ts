import { readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { renderCard } from "./card.ts";
import { detectLabelField, fieldNames, parseJsonl, summarize } from "./stats.ts";

export interface CliOptions {
  input: string;
  out: string;
  title: string;
  labelField: string;
  maxLabels: number;
}

function parseCount(name: string, raw: string): number {
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${name} expects a positive integer`);
  }
  return value;
}

export function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = { input: "", out: "CARD.md", title: "", labelField: "", maxLabels: 20 };
  const positional: string[] = [];
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    const takeValue = (): string => {
      const value = argv[index + 1];
      if (value === undefined || value.startsWith("--")) {
        throw new Error(`missing value for ${arg}`);
      }
      index += 1;
      return value;
    };
    if (arg === "--out") options.out = takeValue();
    else if (arg === "--title") options.title = takeValue();
    else if (arg === "--label-field") options.labelField = takeValue();
    else if (arg === "--max-labels") options.maxLabels = parseCount(arg, takeValue());
    else if (arg.startsWith("--")) throw new Error(`unknown flag ${arg}`);
    else positional.push(arg);
  }
  if (positional.length !== 1) {
    throw new Error("expected exactly one input path");
  }
  options.input = positional[0];
  return options;
}

export function main(argv: string[]): number {
  let options: CliOptions;
  try {
    options = parseArgs(argv);
  } catch (error) {
    process.stderr.write(`dcard: ${(error as Error).message}\n`);
    return 3;
  }

  let text: string;
  try {
    text = readFileSync(options.input, "utf8");
  } catch {
    process.stderr.write(`dcard: cannot read ${options.input}\n`);
    return 1;
  }

  const { records, issues } = parseJsonl(text);
  if (records.length === 0) {
    process.stderr.write("dcard: no valid JSONL records found\n");
    return 2;
  }

  const labelField = options.labelField === "" ? detectLabelField(fieldNames(records)) : options.labelField;
  const stats = summarize(records, Buffer.byteLength(text), labelField, issues);
  const card = renderCard(stats, {
    title: options.title === "" ? basename(options.input) : options.title,
    source: basename(options.input),
    maxLabels: options.maxLabels,
  });
  writeFileSync(options.out, card);
  process.stdout.write(`wrote ${options.out} (${records.length} records, ${issues.length} skipped)\n`);
  return 0;
}

process.exitCode = main(process.argv.slice(2));
