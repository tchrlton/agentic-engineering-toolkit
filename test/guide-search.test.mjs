import assert from "node:assert/strict";
import { test } from "node:test";
import { build } from "../guide/build.mjs";

// Test the code inside the built page, so a mistake while inlining it also fails here.
const html = build();
const start = html.indexOf("// Full-text search for the guide.");
const script = html.slice(start, html.indexOf("(() => {\n", start));
const { queryWords, findSections, excerpt, matchParts } =
  new Function(script + "\nreturn { queryWords, findSections, excerpt, matchParts };")();
const section = (chapter, heading, ...blocks) => ({ chapter, heading, blocks });
const names = (sections, query) => findSections(sections, queryWords(query)).map((s) => s.heading || s.chapter);

test("guide search splits on spaces only and keeps names with punctuation", () => {
  assert.deepEqual(queryWords("  Session   tests\tpass "), ["session", "tests", "pass"]);
  assert.deepEqual(queryWords("c++ AGENTS.md --replace $architect"), ["c++", "agents.md", "--replace", "$architect"]);
  assert.deepEqual(queryWords("“handoff”, (why)? skill skill"), ["handoff", "why", "skill"]);
  assert.deepEqual(queryWords(" ?! "), []);
});

test("guide search needs every word, each from the start of a word", () => {
  const sections = [section("Land a change", "", "Open a pull request, then merge it."), section("Preview", "", "C++ and AGENTS.md storage")];
  assert.deepEqual(names(sections, "merge pull request"), ["Land a change"]);
  assert.deepEqual(names(sections, "merge storage"), []);
  for (const inside of ["view", "rag", "erge"]) assert.deepEqual(names(sections, inside), [], inside);
  for (const found of ["c++", "agents.md", "md", "STOR"]) assert.deepEqual(names(sections, found), ["Preview"], found);
  assert.deepEqual(names(sections, ".*"), []);
});

test("guide search puts chapter titles first, then headings, then body text", () => {
  const sections = [
    section("Start", "Body", "a handoff is mentioned"), section("Start", "Write a handoff", "text"),
    section("Handoff", "", "text"), section("Handoff", "Quick pass", "text"), section("Start", "Later body", "handoff"),
  ];
  assert.deepEqual(names(sections, "handoff"), ["Handoff", "Write a handoff", "Quick pass", "Body", "Later body"]);
  assert.deepEqual(names(sections, "handoff quick"), ["Quick pass"]);
});

test("guide search excerpts show a match, cut between words, and highlight only matches", () => {
  const long = "word ".repeat(60) + "the target phrase " + "tail ".repeat(60);
  const text = excerpt(["nothing here", long], ["target"]);
  assert.match(text, /^…word .*\btarget phrase tail.* tail…$/);
  assert.ok(text.length <= 202);
  assert.ok(excerpt(["x".repeat(400) + "-target"], ["target"]).includes("target"));
  assert.equal(excerpt([], ["target"]), "");
  assert.deepEqual(matchParts("Review the preview, review", ["review"]), [["Review", true], [" the preview, ", false], ["review", true]]);
});
