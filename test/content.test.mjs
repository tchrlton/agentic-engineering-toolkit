import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { build, buildIndex } from "../guide/build.mjs";
import { slug } from "../guide/markdown.mjs";

const files = readdirSync(".", { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile())
  .map((e) => join(e.parentPath, e.name).replaceAll("\\", "/"))
  .filter((f) => !/^(\.git|node_modules|\.agent-work)(?:\/|$)/.test(f));
const markdown = files.filter((f) => f.endsWith(".md"));
const read = (f) => readFileSync(f, "utf8").replaceAll("\r\n", "\n");

test("the committed guide matches its sources", () => {
  assert.ok(read("guide/index.html") === build(), "Run: npm run guide");
  assert.ok(read("guide/llms.txt") === buildIndex(), "Run: npm run guide");
});

test("the agent index links to every offline Markdown source in reading order", () => {
  const html = read("guide/index.html");
  assert.match(html, /href="llms\.txt"/);
  const sources = JSON.parse(/id="sources">([^<]+)</.exec(html)[1]);
  const links = [...read("guide/llms.txt").matchAll(/^- \[.+?\]\((\S+)\)$/gm)];
  assert.deepEqual(links.map(([, url]) => decodeURI(url)), Object.values(sources).flat().map(([file]) =>
    "https://raw.githubusercontent.com/tchrlton/agentic-engineering-toolkit/main/" + file));
});

test("the guide's internal links all resolve", () => {
  const html = build();
  const anchors = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  const ids = new Set(anchors);
  assert.equal(ids.size, anchors.length, "duplicate guide anchor");
  for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.has(id), id);
});

test("relative links point at real files and headings", () => {
  for (const file of markdown) {
    for (const [, href] of read(file).replace(/```[\s\S]*?```/g, "").matchAll(/\]\((?!https?:)([^)\s]+)\)/g)) {
      const [path, hash] = href.split("#");
      const target = path ? join(dirname(file), path) : file;
      assert.ok(existsSync(target), `${file}: ${href}`);
      // Installed guides travel without the rest of the repo.
      if (file.startsWith("workflow/")) assert.equal(dirname(join(target)), "workflow", `${file}: ${href}`);
      if (hash) assert.ok([...read(target).matchAll(/^#+ (.*)$/gm)].some((m) => slug(m[1]) === hash), `${file}: ${href}`);
    }
  }
});

test("published files omit personal paths, email addresses and private document links", () => {
  for (const file of files.filter((f) => f !== "test/content.test.mjs")) {
    const content = read(file);
    assert.doesNotMatch(content, /[a-z]:[\\/]Users[\\/]|\/(Users|home)\/\w|docs\.google\.com\/document\/d\/|t3-thread:\/\//i, file);
    assert.doesNotMatch(content, /[\w.+-]+@(?!example\.com\b)[\w.-]+\.[a-z]{2,}/i, file);
  }
});

test("skills have a name matching their folder and a description", () => {
  for (const file of files.filter((f) => f.endsWith("/SKILL.md"))) {
    const front = /^---\n([\s\S]*?)\n---/.exec(read(file))?.[1] ?? "";
    assert.equal(/^name: (.*)$/m.exec(front)?.[1], dirname(file).split("/").at(-1), file);
    assert.match(front, /^description: \S/m, file);
  }
});

test("all installable skills are readable and copyable offline", () => {
  const html = build();
  const sources = JSON.parse(/id="sources">([^<]+)</.exec(html)[1]);
  const chapters = new Map(Object.values(sources).flat());
  for (const {from} of Object.values(JSON.parse(read("toolkit.json")).skills)) {
    const path = from + "/SKILL.md";
    assert.equal(chapters.get(path), read(path));
  }
  assert.match(read("skills/land-pr/SKILL.md"), /^disable-model-invocation: true$/m);
  assert.match(read("skills/land-pr/agents/openai.yaml"), /allow_implicit_invocation: false/);
});
