import { parseRegister } from "../research/register.mjs";
// Builds guide/index.html, one self-contained offline page, from the Markdown listed in chapters.json.
//   node guide/build.mjs            write the page
//   node guide/build.mjs --check    exit 1 if the committed page is out of date
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import { fileURLToPath } from "node:url";
import { routes } from "../workflows/engine.mjs";
import { render, slug } from "./markdown.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const read = (path) => readFileSync(join(root, path), "utf8").replaceAll("\r\n", "\n");

export function build() {
  parseRegister(read("research/register.md"));
  const chapters = JSON.parse(read("guide/chapters.json")).map((c) => ({ ...c, id: slug(c.title) }));
  const byFile = new Map(chapters.map((c) => [c.file ?? c.folder + "/README.md", c.id]));
  const promptChapter = chapters.find((c) => c.folder);
  // Links between Markdown files become links between chapters.
  const linker = (from) => (href) => {
    if (/^https?:/.test(href)) return href;
    const [path, hash] = href.split("#");
    const file = path ? posix.normalize(posix.join(posix.dirname(from), path)) : from;
    if (promptChapter && posix.dirname(file) === promptChapter.folder && !byFile.has(file))
      return "#" + promptChapter.id + "/" + posix.basename(file, ".md");
    const id = byFile.get(file);
    if (id) return "#" + id + (hash ? "/" + hash : "");
    if (file === "guide/index.html") return "#getting-started";
    throw Error("Missing guide chapter for " + file + " linked from " + from);
  };
  const sources = chapters.map((c) => {
    if (c.file) return { ...c, parts: [[c.file, read(c.file)]] };
    const files = readdirSync(join(root, c.folder)).filter((f) => f.endsWith(".md") && f !== "README.md").sort();
    return { ...c, parts: ["README.md", ...files].map((f) => [`${c.folder}/${f}`, read(`${c.folder}/${f}`)]) };
  });
  const articles = sources.map((c) => {
    const body = c.parts
      .map(([file, md], i) => {
        const body = file.endsWith("/SKILL.md") ? md.replace(/^---\n[\s\S]*?\n---\n/, "") : md;
        const text = body.replace(/^# (.*)\n/, i ? "## $1\n" : "");
        const html = render(text, { prefix: c.id, link: linker(file) });
        if (!i) return html;
        const anchor = `id="${c.id}/${posix.basename(file, ".md")}"`;
        return html.includes(anchor) ? `<section>${html}</section>` : `<section ${anchor}>${html}</section>`;
      })
      .join("\n");
    return `<article id="${c.id}" hidden><p class="group">${c.group}</p><h1 tabindex="-1">${c.title}</h1>\n${body}</article>`;
  });
  let group;
  const nav = chapters
    .map((c) => {
      const heading = c.group === group ? "" : `<p>${(group = c.group)}</p>`;
      return `${heading}<a href="#${c.id}">${c.title}</a>`;
    })
    .join("\n");
  // Keep the Markdown available to offline readers, including skill frontmatter.
  const markdown = Object.fromEntries(sources.map(c => [c.id, c.parts]));
  const slots = {
    routes: JSON.stringify(routes), nav, articles: articles.join("\n"), count: chapters.length,
    sources: JSON.stringify(markdown).replaceAll("<", "\\u003c"),
    reader: read("guide/reader.js"),
    license: read("LICENSE").replaceAll("&", "&amp;").replaceAll("<", "&lt;"),
  };
  return read("guide/template.html").replace(/<!--(nav|articles|count|sources|reader|license|routes)-->/g, (_, key) => slots[key]);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const html = build();
  const out = join(here, "index.html");
  if (process.argv.includes("--check")) {
    if (read("guide/index.html") !== html) {
      console.error("guide/index.html is out of date. Run: npm run guide");
      process.exit(1);
    }
  } else {
    writeFileSync(out, html);
    console.log(`Wrote ${out} (${Buffer.byteLength(html)} bytes)`);
  }
}
