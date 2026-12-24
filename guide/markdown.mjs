// The small Markdown subset this repo uses: headings, paragraphs, lists, tables, fences, rules,
// bold, code and links. Everything else is escaped text.
export const slug = (text) => text.toLowerCase().replace(/[`*]/g, "").replace(/[^\p{L}\p{N}\s-]/gu, "").trim().replace(/\s+/g, "-");
const esc = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

export function inline(text, link = (href) => href) {
  const kept = [];
  const keep = (html) => `\u0000${kept.push(html) - 1}\u0000`;
  let out = text.replace(/`([^`]+)`/g, (_, code) => keep(`<code>${esc(code)}</code>`));
  out = out.replace(/\[((?:[^[\]]|\[[^\]]*\])+)\]\(([^)\s]+)\)/g, (_, label, href) => {
    const to = link(href);
    if (to === null || !/^(?:https?:\/\/|#)/.test(to)) return label;
    const external = /^https?:/.test(to) ? ' target="_blank" rel="noopener noreferrer"' : "";
    return keep(`<a href="${esc(to)}"${external}>`) + label + keep("</a>");
  });
  out = esc(out).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/(^|\W)_([^_]+)_(?=\W|$)/g, "$1<em>$2</em>");
  while (/\u0000\d+\u0000/.test(out)) out = out.replace(/\u0000(\d+)\u0000/g, (_, i) => kept[i]);
  return out;
}

export function render(md, { prefix = "", link } = {}) {
  const lines = md.split("\n");
  const html = [];
  const text = (s) => inline(s, link);
  const cells = (row) => row.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
  for (let i = 0; i < lines.length; ) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    if (line.startsWith("```")) {
      const code = [];
      for (i++; i < lines.length && !lines[i].startsWith("```"); i++) code.push(lines[i]);
      i++;
      html.push(`<div class="code"><button type="button" data-copy>Copy</button><pre>${esc(code.join("\n"))}</pre></div>`);
      continue;
    }
    const heading = /^(#{1,4}) (.*)/.exec(line);
    if (heading) {
      const n = Math.max(2, heading[1].length);
      html.push(`<h${n} id="${prefix}/${slug(heading[2])}">${text(heading[2])}</h${n}>`);
      i++;
      continue;
    }
    if (/^---+$/.test(line)) { html.push("<hr>"); i++; continue; }
    if (line.startsWith("|") && /^\|[\s:|-]+\|$/.test(lines[i + 1] ?? "")) {
      const head = cells(line);
      const rows = [];
      for (i += 2; i < lines.length && lines[i].startsWith("|"); i++) rows.push(cells(lines[i]));
      html.push(`<div class="table"><table><thead><tr>${head.map((c) => `<th scope="col">${text(c)}</th>`).join("")}</tr></thead><tbody>` +
        rows.map((r) => `<tr>${r.map((c, n) => `<td data-label="${esc(head[n] ?? "")}">${text(c)}</td>`).join("")}</tr>`).join("") + "</tbody></table></div>");
      continue;
    }
    const marker = /^(- |\d+\. )/;
    if (marker.test(line)) {
      const tag = line.startsWith("- ") ? "ul" : "ol";
      const items = [];
      // Indented lines continue an item; nested lists are flattened into it.
      for (; i < lines.length && (marker.test(lines[i]) || /^\s+\S/.test(lines[i])); i++) {
        if (marker.test(lines[i])) items.push(lines[i].replace(marker, ""));
        else items[items.length - 1] += "\n" + lines[i].trim();
      }
      html.push(`<${tag}>${items.map((s) => {
        const [first, ...rest] = s.split("\n");
        const sub = rest.filter((r) => r.startsWith("- ")).map((r) => `<li>${text(r.slice(2))}</li>`).join("");
        const more = rest.filter((r) => !r.startsWith("- ")).join(" ");
        return `<li>${text(more ? first + " " + more : first)}${sub ? `<ul>${sub}</ul>` : ""}</li>`;
      }).join("")}</${tag}>`);
      continue;
    }
    const para = [];
    for (; i < lines.length && lines[i].trim() && !/^(#{1,4} |```|\||- |\d+\. |---+$)/.test(lines[i]); i++) para.push(lines[i]);
    if (!para.length) para.push(lines[i++]);
    html.push(`<p>${text(para.join(" "))}</p>`);
  }
  return html.join("\n");
}
