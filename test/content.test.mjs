import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { build } from "../guide/build.mjs";
import { slug } from "../guide/markdown.mjs";

const files = readdirSync(".", { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile())
  .map((e) => join(e.parentPath, e.name).replaceAll("\\", "/"))
  .filter((f) => !/^(\.git|node_modules|\.agent-work)\//.test(f));
const thirdParty = (f) => /^(packs\/gamedev\/skills|skills\/adhd\/references)\//.test(f);
const markdown = files.filter((f) => f.endsWith(".md") && !thirdParty(f));
const read = (f) => readFileSync(f, "utf8").replaceAll("\r\n", "\n");

test("the committed guide matches its sources", () => {
  assert.ok(read("guide/index.html") === build(), "Run: npm run guide");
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

test("pinned skills match their recorded hashes", () => {
  const { skills } = JSON.parse(read("packs/gamedev/catalog.json"));
  assert.equal(readdirSync("packs/gamedev/skills").length, skills.length);
  for (const s of skills) {
    const hash = createHash("sha256").update(readFileSync(`packs/gamedev/skills/gamedev-craft-${s.name}/SKILL.md`)).digest("hex");
    assert.equal(hash, s.sha256, s.name);
  }
});
