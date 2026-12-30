// Check an independent plan against a single batch of runner receipts.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const label = value => typeof value === "string" && value.trim().length > 0;

export function coverage(plan, receipts) {
  const required = plan?.required;
  if (!label(plan?.build) || !Array.isArray(required) || !required.length ||
      !required.every(label) || new Set(required).size !== required.length)
    throw Error("Supply a build and a nonempty list of unique required checks");
  if (!Array.isArray(receipts)) throw Error("Expected an array of receipts");

  const pending = new Set(required);
  const gaps = [];
  for (const row of receipts) {
    if (!pending.delete(row?.id)) throw Error("Unknown or duplicate check: " + row?.id);
    if (row.build !== plan.build) gaps.push(row.id + " has the wrong build");
    else if (row.exit !== 0) gaps.push(row.id + " has no successful exit");
    else if (!Number.isSafeInteger(row.executed) || row.executed < 1)
      gaps.push(row.id + " has no executed work");
  }
  for (const id of pending) gaps.push(id + " is missing");
  return { passed: required.length - gaps.length, total: required.length, gaps };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    const files = process.argv.slice(2);
    if (files.length !== 2) throw Error("Expected plan.json receipts.json");
    const read = file => JSON.parse(readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
    const plan = read(files[0]);
    const { passed, total, gaps } = coverage(plan, read(files[1]));
    console.log(`${passed}/${total} passed on ${plan.build}`);
    for (const gap of gaps) console.error(gap);
    if (gaps.length) process.exitCode = 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}
