# dcard-cli

`dcard` reads a JSONL dataset and writes a Markdown dataset card: record counts, per-field type coverage, missing values, and label distribution. One entry point, no runtime dependencies.

## Quick start

```sh
git clone https://github.com/aroslav925/dcard-cli
cd dcard-cli
node --experimental-strip-types src/cli.ts data.jsonl --out CARD.md
```

Sample input (`data.jsonl`):

```json
{"text": "how do I rotate logs", "label": "ops"}
{"text": "why is my build slow", "label": "build"}
{"text": "why is my build slow", "label": "build"}
```

Sample output (excerpt of `CARD.md`):

```markdown
| metric | value |
| --- | --- |
| records | 3 |
| fields | 2 |
| label field | label |
| parse errors | 0 |
```

## Flags

| flag | default | meaning |
| --- | --- | --- |
| `--out <path>` | `CARD.md` | file the card is written to |
| `--title <text>` | input basename | heading used in the card |
| `--label-field <name>` | auto | column treated as the label |
| `--max-labels <n>` | `20` | label rows kept in the table |

Label detection checks `label`, `labels`, `category`, then `topic` when the flag is absent.

## Exit codes

| code | meaning |
| --- | --- |
| 0 | card written |
| 1 | input file missing or unreadable |
| 2 | no valid JSONL records |
| 3 | invalid or unknown flag |

## Behaviour notes

- Malformed lines are counted as parse errors and skipped, never fatal.
- Field order follows first appearance across the parsed records.
- Label shares use the parsed record count as the denominator.

## Tests

```sh
node --experimental-strip-types --test tests/
```

The suite covers line parsing, field detection, and card rendering, including the empty-label case.
