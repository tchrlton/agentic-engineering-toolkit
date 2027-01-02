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
  // While searching, the address to return to and the scroll position there.
  let searching = null, lastHash = location.hash;
  for (const a of links) select.add(new Option(a.textContent, a.hash));
  const siteTitle = document.title, sidebar = $("nav");
  // Scroll the sidebar only, and only when the link is out of view.
  function revealCurrent(link) {
    const box = sidebar.getBoundingClientRect(), at = link.getBoundingClientRect();
    const top = Math.max(box.top, 0), bottom = Math.min(box.bottom, innerHeight);
    if (at.top < top || at.bottom > bottom) sidebar.scrollTop += at.top - (top + bottom - at.height) / 2;
  }
  function show(focus) {
    searching = null;
    lastHash = location.hash;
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
    document.title = (index ? current.querySelector("h1").textContent + " · " : "") + siteTitle;
    const target = id.includes("/") && document.getElementById(id);
    if (target && current === register) { topic.value = ""; stage.selectedIndex = 0; filterResearch(); }
    if (target) target.scrollIntoView();
    else if (focus) { scrollTo(0, 0); current.querySelector("h1").focus({ preventScroll: true }); }
    revealCurrent(links[index]);
  }
  // Index on first search. Filters hide blocks but leave their text searchable.
  function chapterSections(article) {
    if (searchIndex.has(article)) return searchIndex.get(article);
    const chapter = article.querySelector("h1").textContent, sections = [];
    for (const el of article.querySelectorAll("h1,h2,h3,h4,p:not(.group),li,tr,pre,.path")) {
      if (/^H/.test(el.tagName)) {
        const heading = el.textContent === chapter ? "" : el.textContent;
        sections.push({ chapter, heading, anchor: el.id || article.id, blocks: [] });
      } else {
        const content = el.cells ? Array.from(el.cells, c => c.textContent).join(" · ") : el.textContent;
        const text = content.replace(/\s+/g, " ").trim();
        // A path is searchable but tells a reader little, so text comes first in the excerpt.
        el.matches(".path") ? sections.at(-1).path = text : sections.at(-1).blocks.push(text);
      }
    }
    for (const section of sections) if (section.path) section.blocks.push(section.path);
    searchIndex.set(article, sections);
    return sections;
  }
  const summary = document.createElement("p"), hits = document.createElement("div"), more = document.createElement("button");
  summary.setAttribute("role", "status");
  results.append(summary, hits, more);
  function highlight(el, text, words) {
    for (const [part, match] of matchParts(text, words)) {
      if (!match) { el.append(part); continue; }
      const mark = document.createElement("mark");
      mark.textContent = part;
      el.append(mark);
    }
    return el;
  }
  function addResults(sections, words) {
    for (const { chapter, heading, anchor, blocks } of sections) {
      const link = document.createElement("a");
      link.href = "#" + anchor;
      highlight(link, heading ? chapter + " › " + heading : chapter, words);
      link.append(highlight(document.createElement("span"), excerpt(blocks, words), words));
      hits.append(link);
    }
  }
  function search(limit = 30) {
    const term = query.value.trim(), words = queryWords(term);
    const found = findSections(articles.flatMap(chapterSections), words);
    for (const a of articles) a.hidden = true;
    results.hidden = false;
    pager.hidden = true;
    hits.replaceChildren();
    addResults(found.slice(0, limit), words);
    summary.textContent = found.length ? found.length + (found.length === 1 ? " result" : " results") : "No results for “" + term + "”.";
    more.hidden = found.length > 0 && found.length <= limit;
    more.textContent = found.length ? "Show all " + found.length : "Clear search";
    more.onclick = found.length ? () => {
      addResults(found.slice(limit), words);
      more.hidden = true;
      hits.children[limit].focus();
    } : () => { clearSearch(); query.focus(); };
  }
  // The address is ?q=words for a search and #chapter for a chapter. A sandboxed copy may refuse the change.
  function setAddress(method, term, hash, state = null) {
    const params = new URLSearchParams(location.search);
    term ? params.set("q", term) : params.delete("q");
    try { history[method](state, "", location.pathname + (params.size ? "?" + params : "") + hash); } catch {}
  }
  function clearSearch() {
    const before = searching;
    query.value = "";
    if (!before) return;
    setAddress("replaceState", "", before.hash);
    show(false);
    scrollTo(0, before.y);
  }
  query.addEventListener("input", () => {
    const term = query.value.trim();
    if (!term) return clearSearch();
    setAddress(searching ? "replaceState" : "pushState", term, "");
    searching ??= { hash: lastHash, y: scrollY };
    search();
    // Keep the best result in view without moving a page that already shows it.
    const top = results.getBoundingClientRect().top;
    if (top < 0 || top > innerHeight / 3) scrollTo(0, $(".layout").getBoundingClientRect().top + scrollY);
  });
  function route() {
    const term = new URLSearchParams(location.search).get("q")?.trim();
    if (term && !location.hash) {
      query.value = term;
      searching ??= { hash: lastHash, y: 0 };
      const { y = 0, opened = -1 } = history.state ?? {};
      search(opened < 30 ? 30 : Infinity);
      hits.children[opened]?.focus({ preventScroll: true });
      scrollTo(0, y);
      return;
    }
    query.value = "";
    if (term) setAddress("replaceState", "", location.hash);
    show(true);
  }
  // Following a link, Back and Forward all arrive here. Wait until the browser has done its own scrolling,
  // or it moves a chapter shown too early. hashchange is no use: it skips a move between ?q= and a chapter.
  addEventListener("popstate", () => setTimeout(route));
  document.addEventListener("click", (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    // Remember the place in the results for Back.
    if (searching && link.parentElement === hits)
      setAddress("replaceState", query.value.trim(), "", { y: scrollY, opened: [...hits.children].indexOf(link) });
    // The link can point at the address already shown, which fires no event.
    if (link.hash === location.hash) show(true);
  });
  query.addEventListener("keydown", (e) => {
    if (e.isComposing) return;
    if (e.key === "Escape") clearSearch();
    if (e.key === "Enter" && searching) hits.firstElementChild?.click();
  });
  // Down goes from the box into the results, and Up comes back.
  $(".layout").addEventListener("keydown", (e) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key], stops = [query, ...hits.children];
    const at = stops.indexOf(document.activeElement);
    if (!step || !searching || at < 0 || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    if (at === 0 && step < 0) return;
    e.preventDefault();
    stops[at + step]?.focus();
  });
  document.addEventListener("keydown", (e) => {
    const combo = (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "k";
    const slash = e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest("input,textarea,select");
    if (manual.open || (!combo && !slash)) return;
    e.preventDefault();
    query.focus();
    query.select();
  });
  if (matchMedia("(hover:hover)").matches) query.placeholder = "Search, or press /";
  select.addEventListener("change", () => { location.hash = select.value; });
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
  if (new URLSearchParams(location.search).has("q")) route();
  else show(false);
})();
