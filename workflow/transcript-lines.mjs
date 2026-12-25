// Reads JSONL transcripts, which can be hundreds of MiB, without decoding them. Node 22+.
import { closeSync, openSync, readSync } from "node:fs";

const FIRST = 16 * 1024; // Usually enough to see a header and stop.
const NEXT = 1024 * 1024;

// Yields each line as bytes, with its "\n", so a last line without one is unterminated.
// Only "\n" ends a line: readline also splits on U+2028 and U+2029, which JSON strings may contain.
// A line is a view into a reused buffer. Decode or copy it before asking for the next one.
export function* transcriptLines(file) {
  const fd = openSync(file, "r");
  try {
    let buffer = Buffer.allocUnsafe(FIRST);
    let used = 0;
    for (let count; (count = readSync(fd, buffer, used, buffer.length - used, null)); ) {
      const filled = buffer.subarray(0, used + count);
      let start = 0;
      // The bytes kept from the last read have no "\n", so search only the new ones.
      for (let at = filled.indexOf(10, used); at >= 0; at = filled.indexOf(10, start)) {
        yield filled.subarray(start, at + 1);
        start = at + 1;
      }
      used = filled.length - start;
      // Doubling keeps the total copying for a long line proportional to its length.
      if (buffer.length < Math.max(NEXT, used * 2)) buffer = Buffer.allocUnsafe(Math.max(NEXT, used * 2));
      filled.copy(buffer, 0, start);
    }
    if (used) yield buffer.subarray(0, used);
  } finally {
    closeSync(fd);
  }
}
