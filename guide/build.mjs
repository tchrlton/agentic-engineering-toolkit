import { parseRegister } from "../research/register.mjs";
// Build the offline page and Markdown index from chapters.json.
// Use --check to verify both committed outputs without writing.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import { fileURLToPath } from "node:url";
import { routes } from "../workflows/engine.mjs";
import { render, slug } from "./markdown.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const read = (path) => readFileSync(join(root, path), "utf8").replaceAll("\r\n", "\n");

function loadSources() {
  parseRegister(read("research/register.md"));
  return JSON.parse(read("guide/chapters.json")).map((c) => {
    const files = c.file ? [c.file] : [
      c.folder + "/README.md",
      ...readdirSync(join(root, c.folder)).filter((f) => f.endsWith(".md") && f !== "README.md").sort()
        .map((f) => c.folder + "/" + f),
    ];
    return { ...c, id: slug(c.title), parts: files.map((file) => [file, read(file)]) };
  });
}

export function buildIndex(chapters = loadSources()) {
  const base = "https://raw.githubusercontent.com/tchrlton/agentic-engineering-toolkit/main/";
  const lines = [
    "# Agentic Engineering Toolkit",
    "",
    "> Field guide for working with coding agents. Fetch individual Markdown files as needed. Resolve relative links from each file's URL.",
  ];
  let group;
  for (const chapter of chapters) {
    if (chapter.group !== group) {
      group = chapter.group;
      lines.push("", "## " + group, "");
    }
    for (const [i, [file]] of chapter.parts.entries()) {
      const title = i ? file : chapter.title;
      lines.push(`- [${title}](${base}${file.split("/").map(encodeURIComponent).join("/")})`);
    }
  }
  return lines.join("\n") + "\n";
}

export function build(chapters = loadSources()) {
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
  const articles = chapters.map((c) => {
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
  const markdown = Object.fromEntries(chapters.map(c => [c.id, c.parts]));
  const slots = {
    routes: JSON.stringify(routes), nav, articles: articles.join("\n"), count: chapters.length,
    sources: JSON.stringify(markdown).replaceAll("<", "\\u003c"),
    search: read("guide/search.mjs").replace(/^export /gm, ""),
    reader: read("guide/reader.js"),
    license: read("LICENSE").replaceAll("&", "&amp;").replaceAll("<", "&lt;"),
  };
  return read("guide/template.html").replace(/<!--(nav|articles|count|sources|search|reader|license|routes)-->/g, (_, key) => slots[key]);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const chapters = loadSources();
  for (const [name, content] of [["index.html", build(chapters)], ["llms.txt", buildIndex(chapters)]]) {
    if (process.argv.includes("--check")) {
      if (read("guide/" + name) !== content) {
        console.error(`guide/${name} is out of date. Run: npm run guide`);
        process.exitCode = 1;
      }
    } else {
      writeFileSync(join(here, name), content);
      console.log(`Wrote guide/${name} (${Buffer.byteLength(content)} bytes)`);
    }
  }
}
