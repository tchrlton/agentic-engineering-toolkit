import { closeSync, openSync, readSync } from "node:fs";

// Reuse scratch space only during this synchronous probe. Most headers fit
// in the first read. Never decode a partial line or inspect an unread byte.
const buffer = Buffer.allocUnsafe(128 * 1024);

export function canSkipSession(file, matches) {
  const fd = openSync(file, "r");
  try {
    let offset = 0;
    for (const limit of [8192, 32768, buffer.length]) {
      const count = readSync(fd, buffer, offset, limit - offset);
      const chunk = buffer.subarray(offset, offset + count);
      const lf = chunk.indexOf(10);
      const cr = chunk.indexOf(13);
      const end = cr < 0 || (lf >= 0 && lf < cr) ? lf : cr;
      if (end >= 0) {
        let record;
        try { record = JSON.parse(buffer.toString("utf8", 0, offset + end)); }
        catch { return false; } // Leave blank or malformed lines to the normal reader.
        return record?.type === "session_meta" && !matches(record);
      }
      offset += count;
      if (offset < limit) break;
    }
    return false; // Oversized, incomplete or unterminated first line.
  } finally {
    closeSync(fd);
  }
}
