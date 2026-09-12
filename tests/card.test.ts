import test from "node:test";
import assert from "node:assert/strict";
import { renderCard } from "../src/card.ts";
import { parseJsonl, summarize } from "../src/stats.ts";

const lines = [
  '{"text":"a","label":"ops"}',
  '{"text":"b","label":"build"}',
  '{"text":"c","label":"build"}',
];

function buildCard(maxLabels = 20): string {
  const { records, issues } = parseJsonl(lines.join("\n"));
  const stats = summarize(records, 96, "label", issues);
  return renderCard(stats, { title: "sample", source: "data.jsonl", maxLabels });
}

test("card opens with a titled heading", () => {
  assert.match(buildCard(), /^# Dataset Card: sample\n/);
});

test("summary table reports record and error counts", () => {
  const card = buildCard();
  assert.match(card, /\| records \| 3 \|/);
  assert.match(card, /\| parse errors \| 0 \|/);
});

test("label table renders counts and shares", () => {
  const card = buildCard();
  assert.match(card, /\| build \| 2 \| 66\.7% \|/);
  assert.match(card, /\| ops \| 1 \| 33\.3% \|/);
});

test("records without a label field still produce a note", () => {
  const { records } = parseJsonl('{"text":"a"}');
  const card = renderCard(summarize(records, 13, null), { title: "t", source: "s.jsonl", maxLabels: 5 });
  assert.match(card, /No label values were found\./);
});
