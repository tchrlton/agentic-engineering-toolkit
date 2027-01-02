// Full-text search for the guide. guide/build.mjs inlines this file into the page, and the tests import it.

// Case and curly quotes do not matter. The length stays the same, so an index fits the original text too.
export const fold = (text) => text.toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"');

// Words are separated by spaces. Punctuation inside or after a name is kept, so c++ and AGENTS.md work.
export function queryWords(query) {
  const trimmed = fold(query).split(/\s+/).map((w) => w.replace(/^["'`([]+|["'`()[\],.;:!?]+$/g, ""));
  return [...new Set(trimmed.filter(Boolean))];
}

// Where a word of the text starts with these characters. "view" is not found in "review".
export function wordStart(lower, word, from = 0) {
  for (let at = lower.indexOf(word, from); at >= 0; at = lower.indexOf(word, at + 1)) {
    if (!at || !/[\p{L}\p{N}]/u.test(word[0]) || !/[\p{L}\p{N}]/u.test(lower[at - 1])) return at;
  }
  return -1;
}

// A section is { chapter, heading, blocks }. The heading is empty for the top of a chapter.
// Every word must appear in the section. Names count for more than body text, and ties keep reading order.
export function findSections(sections, words) {
  if (!words.length) return [];
  const has = (text) => words.every((word) => wordStart(text, word) >= 0);
  const groups = [[], [], [], [], []];
  for (const section of sections) {
    const chapter = fold(section.chapter), heading = fold(section.heading), name = chapter + "\n" + heading;
    section.lower ??= name + "\n" + fold(section.blocks.join("\n"));
    if (!has(section.lower)) continue;
    const rank = has(chapter) && !heading ? 0 : has(heading) ? 1 : has(chapter) ? 3 : has(name) ? 2 : 4;
    groups[rank].push(section);
  }
  return groups.flat();
}

// The part of a section to show: the block with the most words, cut between words.
export function excerpt(blocks, words) {
  let best = blocks[0] ?? "", most = 0;
  for (const block of blocks) {
    const lower = fold(block);
    const count = words.filter((word) => wordStart(lower, word) >= 0).length;
    if (count > most) [best, most] = [block, count];
  }
  const lower = fold(best);
  const first = Math.min(...words.map((word) => wordStart(lower, word)).filter((at) => at >= 0), best.length);
  let start = 0, end = best.length;
  // Without a space to cut at, as in a long path, cut inside it.
  if (most && first > 60) {
    start = first - 60;
    const space = best.indexOf(" ", start);
    if (space >= 0 && space < first) start = space + 1;
  }
  if (end - start > 200) {
    const space = best.lastIndexOf(" ", start + 200);
    end = space > start + 100 ? space : start + 200;
  }
  return (start ? "…" : "") + best.slice(start, end).replace(end < best.length ? /[\s.,;:·]+$/ : /$^/, "") + (end < best.length ? "…" : "");
}

// Splits text into [string, isMatch] pairs for highlighting.
export function matchParts(text, words) {
  const lower = fold(text), parts = [];
  for (let at = 0; at < text.length; ) {
    let next = text.length, length = 0;
    for (const word of words) {
      const found = wordStart(lower, word, at);
      if (found >= 0 && (found < next || (found === next && word.length > length))) [next, length] = [found, word.length];
    }
    if (next > at) parts.push([text.slice(at, next), false]);
    if (length) parts.push([text.slice(next, next + length), true]);
    at = next + length;
  }
  return parts;
}
