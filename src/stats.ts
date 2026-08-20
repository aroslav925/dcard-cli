export type JsonRecord = Record<string, unknown>;

export interface FieldSummary {
  name: string;
  present: number;
  missing: number;
  types: Record<string, number>;
  unique: number;
  samples: string[];
}

export interface LabelCount {
  label: string;
  count: number;
}

export interface ParseIssue {
  line: number;
  reason: string;
}

export interface DatasetStats {
  records: number;
  bytes: number;
  labelField: string | null;
  fields: FieldSummary[];
  labels: LabelCount[];
  issues: ParseIssue[];
}

const SAMPLE_LIMIT = 3;
const UNIQUE_LIMIT = 5000;
const VALUE_LIMIT = 60;
const LABEL_CANDIDATES = ["label", "labels", "category", "topic"];

export function typeOf(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value;
}

export function renderValue(value: unknown): string {
  const text = typeof value === "string" ? value : JSON.stringify(value) ?? "null";
  return text.length > VALUE_LIMIT ? `${text.slice(0, VALUE_LIMIT - 3)}...` : text;
}

export function parseJsonl(text: string): { records: JsonRecord[]; issues: ParseIssue[] } {
  const records: JsonRecord[] = [];
  const issues: ParseIssue[] = [];
  const lines = text.split("\n");
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim();
    if (line === "") continue;
    try {
      const parsed: unknown = JSON.parse(line);
      if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
        issues.push({ line: index + 1, reason: "record is not an object" });
        continue;
      }
      records.push(parsed as JsonRecord);
    } catch (error) {
      issues.push({ line: index + 1, reason: (error as Error).message });
    }
  }
  return { records, issues };
}

export function fieldNames(records: JsonRecord[]): string[] {
  const names: string[] = [];
  const seen = new Set<string>();
  for (const record of records) {
    for (const key of Object.keys(record)) {
      if (seen.has(key)) continue;
      seen.add(key);
      names.push(key);
    }
  }
  return names;
}

function summarizeField(name: string, records: JsonRecord[]): FieldSummary {
  const types: Record<string, number> = {};
  const seen = new Set<string>();
  const samples: string[] = [];
  let present = 0;
  for (const record of records) {
    const value = record[name];
    if (!(name in record) || value === undefined) continue;
    present += 1;
    const kind = typeOf(value);
    types[kind] = (types[kind] ?? 0) + 1;
    if (seen.size < UNIQUE_LIMIT) {
      const rendered = renderValue(value);
      if (!seen.has(rendered)) {
        seen.add(rendered);
        if (samples.length < SAMPLE_LIMIT) samples.push(rendered);
      }
    }
  }
  return { name, present, missing: records.length - present, types, unique: seen.size, samples };
}

export function detectLabelField(names: string[]): string | null {
  for (const candidate of LABEL_CANDIDATES) {
    if (names.includes(candidate)) return candidate;
  }
  return null;
}

export function collectLabels(records: JsonRecord[], labelField: string | null): LabelCount[] {
  if (labelField === null) return [];
  const counts = new Map<string, number>();
  for (const record of records) {
    const value = record[labelField];
    const values = Array.isArray(value) ? value : [value];
    for (const item of values) {
      if (item === undefined || item === null || item === "") continue;
      const label = String(item);
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

export function summarize(
  records: JsonRecord[],
  bytes: number,
  labelField: string | null,
  issues: ParseIssue[] = [],
): DatasetStats {
  return {
    records: records.length,
    bytes,
    labelField,
    fields: fieldNames(records).map((name) => summarizeField(name, records)),
    labels: collectLabels(records, labelField),
    issues,
  };
}
