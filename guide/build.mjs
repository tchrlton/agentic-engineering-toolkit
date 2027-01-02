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

// Controls are written here rather than by the reader, so nothing moves when its script runs.
const stepNames = Object.fromEntries(Object.entries(routes).map(([name, steps]) => [name, steps.map((step) =>
  Array.isArray(step) ? "In parallel: " + step.join(" + ") : step === "approval" ? "Pause for the owner's decision" : step)]));

function addControls(id, html) {
  if (id === "getting-started") return html.replace(/<ol>([\s\S]*?)<\/ol>/, (_, items) =>
    `<ol class="checklist">${items.replace(/<li>([\s\S]*?)<\/li>/g, '<li><label><input type="checkbox">$1</label></li>')}</ol>`);
  if (id === "run-a-workflow") {
    const names = Object.keys(stepNames);
    return html.replace("<h2", () => `<label>Preview the steps in a workflow<select aria-label="Preview a workflow" style="display: block;">${names.map((n) => `<option value="${n}">${n}</option>`).join("")}</select></label>` +
      `<ol aria-live="polite">${stepNames[names[0]].map((step) => `<li>${step}</li>`).join("")}</ol><h2`);
  }
  if (id === "evaluating-a-skill") return html.replace(/<tbody>([\s\S]*?)<\/tbody><\/table><\/div>/, (table) => table.replace(/<tr>(.*?)<\/tr>/g, (row) => {
    const name = /<td[^>]*>(.*?)<\/td>/.exec(row)[1].replace(/<[^>]+>/g, "");
    let column = 0;
    return row.replace(/<td data-label="([^"]*)">(.*?)<\/td>/g, (cell, label) =>
      column++ ? cell.replace(/<\/td>$/, () => `<textarea rows="1" aria-label="${name}, ${label}"></textarea></td>`) : cell);
  }) + '<button data-copy="trials">Copy trial results</button>');
  return html;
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
  const pathButton = (file) => `<button class="path" data-copy="path" title="Copy repository path" aria-label="Copy path ${file}">${file}</button>`;
  const articles = chapters.map((c, index) => {
    const body = c.parts
      .map(([file, md], i) => {
        const body = file.endsWith("/SKILL.md") ? md.replace(/^---\n[\s\S]*?\n---\n/, "") : md;
        const text = body.replace(/^# (.*)\n/, i ? "## $1\n" : "");
        let html = addControls(i ? "" : c.id, render(text, { prefix: c.id, link: linker(file) }));
        if (!i) return html;
        html = html.replace(/<\/h2>/, (end) => end + pathButton(file));
        const anchor = `id="${c.id}/${posix.basename(file, ".md")}"`;
        return html.includes(anchor) ? `<section>${html}</section>` : `<section ${anchor}>${html}</section>`;
      })
      .join("\n");
    const tools = `<div class="tools">${c.group}  /  ${index + 1} of ${chapters.length}<button data-copy="chapter">Copy chapter</button></div>`;
    return `<article id="${c.id}"${index ? " hidden" : ""}>${tools}<p class="group">${c.group}</p><h1 tabindex="-1">${c.title}</h1>${pathButton(c.parts[0][0])}\n${body}</article>`;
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
    routes: JSON.stringify(stepNames), nav, articles: articles.join("\n"), count: chapters.length,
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
