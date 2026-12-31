// CSV column count: one integer per input line.
// Fields = commas outside double-quoted sections + 1 (empty line = 1).
// A double-quote opens a quoted section until the next double-quote;
// a doubled double-quote inside a quoted section is one literal quote
// and does not close the section. Quote state resets at each newline:
// the brief counts fields per line, so a section never spans lines.
//
// Byte scan is exact for UTF-8: comma (44), quote (34) and newline (10)
// are ASCII and never occur inside a multibyte UTF-8 sequence, and a
// carriage return is ordinary field content that cannot affect the count.
//
// Line convention (asserted in tests): lines are separated by "\n"; a trailing "\n" ends the
// last line instead of starting a new empty one, and an empty file has
// no lines. So "" -> no output, "\n" -> "1\n", "a\n\n" -> "1\n1\n".
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { join, basename } from "node:path";

function solve(buf: Buffer): string {
  const counts: number[] = [];
  let commas = 0;
  let inQuotes = false;
  const len = buf.length;
  for (let i = 0; i < len; i++) {
    const b = buf[i];
    if (b === 10) {
      counts.push(commas + 1);
      commas = 0;
      inQuotes = false;
    } else if (b === 34) {
      if (inQuotes) {
        if (i + 1 < len && buf[i + 1] === 34) i++; // escaped literal quote
        else inQuotes = false;
      } else {
        inQuotes = true;
      }
    } else if (b === 44 && !inQuotes) {
      commas++;
    }
  }
  // A final line with no terminating newline still counts.
  if (len > 0 && buf[len - 1] !== 10) counts.push(commas + 1);
  return counts.length === 0 ? "" : counts.join("\n") + "\n";
}

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const arg = process.argv[2];

if (arg) {
  const out = solve(readFileSync(arg));
  process.stdout.write(out);
  // Also drop <id>.out in the output dir when one is mounted, so the
  // entry satisfies the /input -> /output convention either way.
  try {
    mkdirSync(outputDir, { recursive: true });
    writeFileSync(join(outputDir, basename(arg).replace(/\.in$/, "") + ".out"), out);
  } catch {}
} else {
  const names = readdirSync(inputDir).sort();
  const inputs = names.filter((n) => n.endsWith(".in"));
  const files = inputs.length > 0 ? inputs : names;
  mkdirSync(outputDir, { recursive: true });
  for (const name of files) {
    const out = solve(readFileSync(join(inputDir, name)));
    writeFileSync(join(outputDir, name.replace(/\.in$/, "") + ".out"), out);
    if (files.length === 1) process.stdout.write(out);
  }
}
