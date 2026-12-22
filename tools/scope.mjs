// Chooses checks from changed paths. Anything that is not clearly documentation runs the main check.
export function selectChecks(paths, { check, docs, rules }) {
  const isDoc = (path) => docs.some((pattern) => new RegExp(pattern).test(path));
  const code = paths.filter((path) => !isDoc(path));
  const commands = [];
  // No paths means the diff is unknown, so fail closed.
  if (check && (paths.length === 0 || code.length > 0)) commands.push(check);
  for (const rule of rules) {
    const hit = paths.length === 0 || paths.some((path) => rule.paths.some((p) => new RegExp(p).test(path)));
    if (hit && !commands.includes(rule.run)) commands.push(rule.run);
  }
  return { commands, docsOnly: paths.length > 0 && code.length === 0 };
}
