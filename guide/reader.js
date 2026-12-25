(() => {
  const $ = (s) => document.querySelector(s);
  const articles = [...document.querySelectorAll("article")];
  const searchIndex = new Map();
  const links = [...document.querySelectorAll("nav a")];
  const query = $("#query"), results = $("#results"), select = $("select");
  const sources = JSON.parse($("#sources").textContent);
  const pager = $(".pager"), manual = $(".manual");
  const markdown = parts => parts.map(([, md]) => md.trimEnd()).join("\n\n");
  function copyButton(label, value) {
    const button = document.createElement("button");
    button.textContent = label;
    button.dataset.copy = value;
    return button;
  }
  articles.forEach((article, index) => {
    const tools = document.createElement("div");
    tools.className = "tools";
    tools.textContent = article.querySelector(".group").textContent + "  /  " + (index + 1) + " of " + articles.length;
    tools.append(copyButton("Copy chapter", "chapter"));
    article.prepend(tools);
    sources[article.id].forEach(([file], i) => {
      const button = copyButton(file, "path");
      button.className = "path";
      button.title = "Copy repository path";
      button.setAttribute("aria-label", "Copy path " + file);
      const container = i ? article.querySelectorAll("section")[i - 1] : article;
      container.querySelector("h1,h2").after(button);
    });
  });

  // Keep interactive fields local to this page and derive their labels from the guide.
  const routes = JSON.parse($("#routes").textContent);
  const chooser = document.createElement("select");
  chooser.setAttribute("aria-label", "Preview a workflow");
  chooser.style.display = "block";
  const steps = document.createElement("ol");
  steps.setAttribute("aria-live", "polite");
  for (const name of Object.keys(routes)) chooser.add(new Option(name, name));
  chooser.onchange = () => {
    searchIndex.delete(steps.closest("article"));
    steps.replaceChildren();
    for (const step of routes[chooser.value]) {
      const item = document.createElement("li");
      item.textContent = Array.isArray(step) ? "In parallel: " + step.join(" + ") :
        step === "approval" ? "Pause for the owner's decision" : step;
      steps.append(item);
    }
  };
  const preview = document.createElement("label");
  preview.textContent = "Preview the steps in a workflow";
  preview.append(chooser);
  $("#run-a-workflow h2").before(preview, steps);
  chooser.onchange();

  const list = $("#getting-started ol");
  if (list) {
    list.className = "checklist";
    for (const item of list.children) {
      const label = document.createElement("label"), box = document.createElement("input");
      box.type = "checkbox";
      label.append(box, ...item.childNodes);
      item.append(label);
    }
  }
  const library = $("#resources");
  const filter = document.createElement("input");
  filter.type = "search";
  filter.placeholder = "Filter resources by author, tool or topic";
  filter.setAttribute("aria-label", filter.placeholder);
  filter.className = "filter";
  const total = document.createElement("span");
  total.className = "label";
  total.setAttribute("role", "status");
  library.querySelector("h2").before(filter, total);
  filter.oninput = () => {
    const term = filter.value.toLowerCase().trim();
    let matches = 0;
    for (const list of library.querySelectorAll("ul")) {
      const heading = list.previousElementSibling;
      for (const el of list.children) {
        const content = [heading.textContent, el.textContent, el.querySelector("a")?.href].join(" ");
        el.hidden = !content.toLowerCase().includes(term);
        if (!el.hidden) matches++;
      }
      list.hidden = !list.querySelector("li:not([hidden])");
      if (heading.matches("h2")) heading.hidden = list.hidden;
    }
    total.textContent = term ? matches + (matches === 1 ? " result" : " results") : "";
  };

  const register = $("#research-register");
  const controls = document.createElement("div");
  controls.className = "research-controls";
  const topic = document.createElement("input");
  topic.type = "search";
  topic.placeholder = "Search people, sources or techniques";
  topic.setAttribute("aria-label",topic.placeholder);
  const stage = document.createElement("select");
  stage.setAttribute("aria-label","Research stage or due date");
  const count = document.createElement("output");
  controls.append(topic, stage, count);
  register.querySelector("h2").before(controls);
  const records = [...register.querySelectorAll("h2")].map(h => {
    const list = h.nextElementSibling;
    const section = document.createElement("section");
    h.before(section);
    section.append(h,list);
    const field = name => [...list.children].find(li => li.textContent.startsWith(name + ": ")).textContent.slice(name.length+2);
    return {section, stage:field("Stage"), due:field("Revisit")};
  });
  const today = new Date().toISOString().slice(0,10);
  function matches(r, value) {
    if (value === "Due") return r.due <= today;
    return value === "All stages" || r.stage === value;
  }
  for (const value of ["All stages","Discovered","Documented","Implemented","Validated","Due"]) {
    const n = records.filter(r => matches(r,value)).length;
    stage.add(new Option(value + " (" + n + ")",value));
  }
  function filterResearch() {
    let visible = 0;
    for (const r of records) {
      r.section.hidden = !matches(r,stage.value) ||
        !r.section.textContent.toLowerCase().includes(topic.value.toLowerCase().trim());
      if (!r.section.hidden) visible++;
    }
    count.textContent = visible ? visible + " of " + records.length + " techniques" : "No matches. Try another stage or search.";
  }
  topic.oninput = stage.onchange = filterResearch;
  filterResearch();

  const trials = $("#evaluating-a-skill table");
  for (const row of trials.tBodies[0].rows) {
    for (const cell of [...row.cells].slice(1)) {
      const field = document.createElement("textarea");
      field.rows = 1;
      field.setAttribute("aria-label", row.cells[0].textContent + ", " + cell.dataset.label);
      cell.append(field);
    }
  }
  trials.parentElement.after(copyButton("Copy trial results", "trials"));
  for (const a of links) select.add(new Option(a.textContent, a.hash));
  function show(focus) {
    let id = location.hash.slice(1);
    try { id = decodeURIComponent(id); } catch { id = ""; }
    const current = articles.find((a) => a.id === id.split("/")[0]) || articles[0];
    results.hidden = true;
    pager.hidden = false;
    const index = articles.indexOf(current);
    [...pager.children].forEach((a, i) => {
      const dest = links[index + (i ? 1 : -1)];
      a.hidden = !dest;
      if (dest) {
        a.href = dest.hash;
        a.textContent = i ? dest.textContent + " →" : "← " + dest.textContent;
      }
    });
    if (current === library && filter.value) { filter.value = ""; filter.oninput(); }
    for (const a of articles) a.hidden = a !== current;
    for (const a of links) a.hash === "#" + current.id ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
    select.value = "#" + current.id;
    const target = id.includes("/") && document.getElementById(id);
    if (target && current === register) { topic.value = ""; stage.selectedIndex = 0; filterResearch(); }
    if (target) target.scrollIntoView();
    else if (focus) { scrollTo(0, 0); current.querySelector("h1").focus({ preventScroll: true }); }
  }
  // Index on first search. Filters hide blocks but leave their text searchable.
  function searchBlocks(article) {
    if (searchIndex.has(article)) return searchIndex.get(article);
    const blocks = [];
    const chapter = article.querySelector("h1").textContent;
    let label = chapter, anchor = article.id;
    for (const el of article.querySelectorAll("h1,h2,h3,p:not(.group),li,tr,pre,.path")) {
      if (/^H/.test(el.tagName)) {
        const heading = el.textContent;
        label = chapter === heading ? chapter : chapter + ": " + heading;
        anchor = el.id || article.id;
      }
      const content = el.cells ? Array.from(el.cells, c => c.textContent).join(" · ") : el.textContent;
      const text = content.replace(/\s+/g, " ");
      blocks.push({ label, anchor, text, lower: text.toLowerCase() });
    }
    searchIndex.set(article, blocks);
    return blocks;
  }
  function search() {
    const term = query.value.trim().toLowerCase();
    if (!term) return show(false);
    for (const a of articles) a.hidden = true;
    results.hidden = false;
    pager.hidden = true;
    results.replaceChildren();
    // One result per matching block, grouped by chapter order.
    let count = 0, displayed = 0;
    for (const a of articles) {
      let shown = 0;
      for (const { label, anchor, text, lower } of searchBlocks(a)) {
        const at = lower.indexOf(term);
        if (at < 0) continue;
        count++;
        if (++shown > 5) continue;
        displayed++;
        const link = document.createElement("a"), detail = document.createElement("span");
        link.href = "#" + anchor;
        link.textContent = label;
        detail.textContent = (at > 60 ? "…" : "") + text.slice(Math.max(0, at - 60), at + 140);
        link.append(detail);
        results.append(link);
      }
    }
    const summary = document.createElement("p");
    summary.setAttribute("role", "status");
    summary.textContent = count ? count + (count === 1 ? " match" : " matches") : "No matches. Try a shorter phrase.";
    if (displayed < count) summary.textContent += ". Showing the first five per chapter. Narrow the search for more.";
    results.prepend(summary);
  }
  addEventListener("hashchange", () => { query.value = ""; show(true); });
  // A result can point at the page already in the address bar, which fires no hashchange.
  document.addEventListener("click", (e) => { if (e.target.closest('a[href^="#"]')?.hash === location.hash) { query.value = ""; show(true); } });
  query.addEventListener("input", search);
  query.addEventListener("keydown", (e) => { if (e.key === "Escape") { query.value = ""; show(false); } });
  select.addEventListener("change", () => { query.value = ""; location.hash = select.value; show(true); });
  manual.querySelector("button").onclick = () => manual.close();
  const labels = new WeakMap();
  document.addEventListener("click", async (e) => {
    const button = e.target.closest("[data-copy]");
    if (!button) return;
    if (!labels.has(button)) labels.set(button, button.textContent);
    const original = labels.get(button);
    function setLabel(text) {
      button.textContent = text;
      if (button.dataset.copy === "path") searchIndex.delete(button.closest("article"));
    }
    let value;
    switch (button.dataset.copy) {
      case "all": value = markdown(articles.flatMap(a => sources[a.id])); break;
      case "chapter": value = markdown(sources[button.closest("article").id]); break;
      case "path": value = original; break;
      case "trials":
        value = JSON.stringify([...trials.tBodies[0].rows].map(row =>
          Object.fromEntries([...row.cells].map(cell => [cell.dataset.label, cell.querySelector("textarea")?.value ?? cell.textContent]))
        ), null, 2);
        break;
      default: value = button.nextElementSibling.textContent;
    }
    try {
      await navigator.clipboard.writeText(value);
      setLabel("Copied");
    } catch {
      const field = manual.querySelector("textarea");
      field.value = value;
      manual.showModal();
      field.select();
    }
    setTimeout(() => setLabel(original), 1600);
  });
  show(false);
})();
