import type { DatasetStats } from "./stats.ts";

export interface CardOptions {
  title: string;
  source: string;
  maxLabels: number;
}

function cell(value: string): string {
  return value.replace(/\|/g, "\\|");
}

function typeSummary(types: Record<string, number>): string {
  const parts = Object.entries(types).map(([name, count]) => `${name} ${count}`);
  return parts.length > 0 ? parts.join(", ") : "none";
}

export function renderCard(stats: DatasetStats, options: CardOptions): string {
  const lines: string[] = [];
  lines.push(`# Dataset Card: ${options.title}`, "");
  lines.push(`Generated from \`${options.source}\` by dcard. Counts cover parsed records only.`, "");

  lines.push("## Summary", "");
  lines.push("| metric | value |", "| --- | --- |");
  lines.push(`| records | ${stats.records} |`);
  lines.push(`| fields | ${stats.fields.length} |`);
  lines.push(`| label field | ${stats.labelField ?? "none"} |`);
  lines.push(`| parse errors | ${stats.issues.length} |`);
  lines.push(`| input bytes | ${stats.bytes} |`);

  lines.push("", "## Fields", "");
  lines.push("| field | present | missing | types | unique |", "| --- | --- | --- | --- | --- |");
  for (const field of stats.fields) {
    lines.push(
      `| ${cell(field.name)} | ${field.present} | ${field.missing} | ${typeSummary(field.types)} | ${field.unique} |`,
    );
  }

  lines.push("", "## Label distribution", "");
  if (stats.labels.length === 0) {
    lines.push("No label values were found.", "");
  } else {
    lines.push("| label | count | share |", "| --- | --- | --- |");
    for (const label of stats.labels.slice(0, options.maxLabels)) {
      const share = stats.records === 0 ? 0 : label.count / stats.records;
      lines.push(`| ${cell(label.label)} | ${label.count} | ${(share * 100).toFixed(1)}% |`);
    }
    lines.push("");
  }

  lines.push("## Sample values", "");
  for (const field of stats.fields) {
    const samples = field.samples.map((value) => `\`${cell(value)}\``).join(", ");
    lines.push(`- **${cell(field.name)}**: ${samples === "" ? "no values" : samples}`);
  }

  lines.push("", "## Notes", "");
  lines.push("- Field order follows first appearance across the parsed records.");
  lines.push("- Label shares use the parsed record count as the denominator.");
  lines.push("- Malformed lines are excluded from every table and counted above.");
  return `${lines.join("\n")}\n`;
}
