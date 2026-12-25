// Mirrors research issues onto one GitHub Project. Labels stay the source of truth: sync only copies them to the board.
// Needs the project scope once: gh auth refresh -s project
import { config, gh, graphql, isMain, issuesOf, keyOf, labelled } from "./config.mjs";

const title = s => s.split("-").map((w, i) => i ? w : w[0].toUpperCase() + w.slice(1)).join(" ");
const COLORS = ["GRAY", "BLUE", "PURPLE", "YELLOW", "ORANGE", "GREEN", "GREEN", "GREEN", "GRAY", "RED"];
const EVIDENCE = ["Untested", "Supported", "Inconclusive", "Rejected"];
export const FIELDS = {
  Priority: config.priorities.map(title), Discipline: config.disciplines.map(title), Evidence: EVIDENCE,
  Impact: ["High", "Medium", "Low"], Effort: ["Small", "Medium", "Large"]
};
export const VIEWS = [
  { name: "Needs my decision", layout: "table", filter: 'is:open status:"Ready for review"' },
  { name: "Pipeline", layout: "board", filter: "is:issue" },
  { name: "Inbox", layout: "table", filter: "is:open status:Discovered,Investigating" },
  { name: "Needs an experiment", layout: "table", filter: "is:open status:Documented,Evaluating" },
  { name: "Approved to build", layout: "table", filter: "is:open status:Approved" },
  { name: "Awaiting validation", layout: "table", filter: "status:Implemented" },
  { name: "Adopted", layout: "table", filter: "status:Validated" },
  { name: "Deferred and rejected", layout: "table", filter: "status:Deferred,Rejected" },
  { name: "Roadmap", layout: "roadmap", filter: "is:open" }
];

export function boardValues(issue, comments) {
  const verdict = comments.filter(c => c.user.login === "github-actions[bot]")
    .map(c => /<!-- evidence:(\w+) -->/.exec(c.body)?.[1]).filter(Boolean).at(-1);
  const [stage] = labelled(issue, "research"), [priority] = labelled(issue, "priority"), [area] = labelled(issue, "area");
  const review = new Date(Date.parse(issue.created_at) + config.staleDays * 86400000).toISOString().slice(0, 10);
  return { Status: stage && title(stage), Priority: priority && title(priority), Discipline: area && title(area),
    Evidence: title(EVIDENCE.includes(title(verdict ?? "untested")) ? verdict ?? "untested" : "untested"),
    "Review by": review };
}

function project() {
  const me = graphql("{ viewer { id login projectsV2(first:100) { nodes { id number title url closed } } } }").viewer;
  return { me, found: me.projectsV2.nodes.find(p => p.title === config.project && !p.closed) };
}
const fieldsOf = id => graphql(`query($id:ID!) { node(id:$id) { ... on ProjectV2 { fields(first:50) { nodes {
  ... on ProjectV2FieldCommon { id databaseId name dataType } ... on ProjectV2SingleSelectField { options { id name } } } }
  views(first:50) { nodes { name } } } } }`, { id }).node;
const options = (names, colors = []) => names.map((name, i) => ({ name, description: "", color: colors[i] ?? "GRAY" }));

function setup() {
  let { me, found } = project();
  found ??= graphql(`mutation($owner:ID!,$title:String!) { createProjectV2(input:{ownerId:$owner,title:$title}) {
    projectV2 { id number title url } } }`, { owner: me.id, title: config.project }).createProjectV2.projectV2;
  const existing = fieldsOf(found.id);
  const field = name => existing.fields.nodes.find(f => f.name === name);
  const stages = config.stages.map(title);
  // Replacing options clears values already on the board, so only do it when the stages differ.
  if (field("Status").options.map(o => o.name).join() !== stages.join())
    graphql(`mutation($field:ID!,$options:[ProjectV2SingleSelectFieldOptionInput!]!) { updateProjectV2Field(input:{
      fieldId:$field,singleSelectOptions:$options}) { clientMutationId } }`, { field: field("Status").id, options: options(stages, COLORS) });
  const create = (name, dataType, choices) => field(name) || graphql(`mutation($project:ID!,$name:String!,$type:ProjectV2CustomFieldType!,
    $options:[ProjectV2SingleSelectFieldOptionInput!]) { createProjectV2Field(input:{projectId:$project,name:$name,dataType:$type,
    singleSelectOptions:$options}) { clientMutationId } }`, { project: found.id, name, type: dataType, options: choices });
  for (const [name, names] of Object.entries(FIELDS)) create(name, "SINGLE_SELECT", options(names));
  create("Review by", "DATE");
  for (const repo of config.repos) {
    const id = gh(["api", "repos/" + repo]).node_id;
    graphql(`mutation($project:ID!,$repo:ID!) { linkProjectV2ToRepository(input:{projectId:$project,repositoryId:$repo}) {
      clientMutationId } }`, { project: found.id, repo: id });
  }
  const fields = fieldsOf(found.id).fields.nodes;
  const visible = ["Title", "Status", "Priority", "Discipline", "Evidence", "Review by", "Repository"]
    .map(n => fields.find(f => f.name === n)?.databaseId).filter(Boolean);
  for (const view of VIEWS.filter(v => !existing.views.nodes.some(e => e.name === v.name)))
    gh(["api", `users/${me.login}/projectsV2/${found.number}/views`, "-H", "X-GitHub-Api-Version: 2026-03-10", "--input", "-"],
      view.layout === "roadmap" ? view : { ...view, visible_fields: visible });
  return found;
}

function sync() {
  const { found } = project();
  if (!found) throw Error("Run node research/project.mjs setup first");
  const fields = fieldsOf(found.id).fields.nodes;
  for (const repo of config.repos) for (const issue of issuesOf(repo).filter(i => keyOf(i.body))) {
    const comments = gh(["api", `repos/${repo}/issues/${issue.number}/comments?per_page=100`, "--paginate", "--slurp"]).flat();
    const item = graphql(`mutation($project:ID!,$content:ID!) { addProjectV2ItemById(input:{projectId:$project,contentId:$content}) {
      item { id } } }`, { project: found.id, content: issue.node_id }).addProjectV2ItemById.item.id;
    const values = boardValues(issue, comments);
    // One request per issue. Each field gets its own alias.
    const updates = Object.entries(values).filter(([, v]) => v).map(([name, value], i) => {
      const field = fields.find(f => f.name === name), option = field?.options?.find(o => o.name === value);
      if (!field || field.options && !option) throw Error(`The board has no ${name} option called ${value}. Run setup.`);
      const data = option ? { singleSelectOptionId: option.id } : { date: value };
      return { alias: "v" + i, input: { projectId: found.id, itemId: item, fieldId: field.id, value: data } };
    });
    graphql(`mutation(${updates.map(u => `$${u.alias}:UpdateProjectV2ItemFieldValueInput!`).join()}) { ${updates.map(u =>
      `${u.alias}:updateProjectV2ItemFieldValue(input:$${u.alias}) { clientMutationId }`).join(" ")} }`,
    Object.fromEntries(updates.map(u => [u.alias, u.input])));
    console.log(repo + "#" + issue.number, Object.values(values).join(" | "));
  }
  console.log(found.url);
}

if (isMain(import.meta.url)) {
  const action = process.argv[2];
  if (!["setup", "sync"].includes(action)) throw Error("Use setup or sync");
  if (action === "setup") console.log(setup().url);
  sync();
}
