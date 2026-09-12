import test from "node:test";
import assert from "node:assert/strict";
import { detectLabelField, fieldNames, parseJsonl, summarize } from "../src/stats.ts";

const sample = [
  '{"text":"a","label":"ops","tags":["x"]}',
  '{"text":"b","label":"build"}',
  "not json",
  '{"text":"c"}',
  "",
].join("\n");

test("parseJsonl keeps valid records and reports bad lines", () => {
  const { records, issues } = parseJsonl(sample);
  assert.equal(records.length, 3);
  assert.equal(issues.length, 1);
  assert.equal(issues[0].line, 3);
});

test("fieldNames follows first appearance order", () => {
  const { records } = parseJsonl(sample);
  assert.deepEqual(fieldNames(records), ["text", "label", "tags"]);
});

test("detectLabelField prefers known label names", () => {
  assert.equal(detectLabelField(["text", "label"]), "label");
  assert.equal(detectLabelField(["category", "label"]), "label");
  assert.equal(detectLabelField(["text"]), null);
});

test("summarize counts labels, types, and missing values", () => {
  const { records, issues } = parseJsonl(sample);
  const stats = summarize(records, 128, "label", issues);
  assert.equal(stats.records, 3);
  assert.equal(stats.issues.length, 1);
  assert.equal(stats.labels[0].label, "build");
  assert.equal(stats.labels[0].count, 1);
  const label = stats.fields.find((field) => field.name === "label");
  assert.equal(label?.present, 2);
  assert.equal(label?.missing, 1);
  assert.equal(label?.types.string, 2);
});
