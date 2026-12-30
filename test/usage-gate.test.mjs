// Property test for the shared usage slots. Operation sequences run against the real gate and a small model
// of its rules, and the files on disk must match the model after every step. The model has 12 reachable
// states, so the test drives every reachable state and operation once, then adds seeded random sequences.
// Replay one sequence with USAGE_PROPERTY_SEED=<seed> node --test test/usage-gate.test.mjs
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

const dir = mkdtempSync(join(tmpdir(), "usage-gate-"));
process.env.AGENT_USAGE_DIR = dir;
const gate = await import("../tools/usage.mjs");
const files = { stop: join(dir, "stopped"), slots: [join(dir, "slot-1"), join(dir, "slot-2")] };

// Small seeded generator, so every failure names a seed that replays it exactly.
function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

// The rules, in plain words:
// 1. While stopped, nobody is admitted.
// 2. A helper may use only the second slot. A main job takes the first free slot.
// 3. A full gate refuses without throwing, so callers can defer.
// 4. A stop never revokes a held lease, and release frees exactly its own slot.
// 5. Reset refuses while any lease is held, and otherwise clears the stop.
function step(model, op) {
  if (op.kind === "stop") return void (model.stopped = true);
  if (op.kind === "reset") return model.held.some(Boolean) ? "refused" : void (model.stopped = false);
  if (op.kind === "release") return void (model.held[op.slot] = null);
  if (model.stopped) return "stopped";
  const slot = (op.role === "helper" ? [1] : [0, 1]).find(i => !model.held[i]);
  if (slot === undefined) return "busy";
  model.held[slot] = op.role;
  return slot;
}

function act(leases, op) {
  if (op.kind === "stop") return void gate.stopLaunches();
  if (op.kind === "reset") {
    try { gate.reset(); } catch (error) { if (/Wait for active jobs/.test(error.message)) return "refused"; throw error; }
    return;
  }
  if (op.kind === "release") {
    leases[op.slot]();
    return void (leases[op.slot] = null);
  }
  let release;
  try { release = gate.reserve(op.role); } catch (error) { if (/Shared quota stop/.test(error.message)) return "stopped"; throw error; }
  if (!release) return "busy";
  const slot = files.slots.findIndex((file, i) => !leases[i] && existsSync(file));
  leases[slot] = release;
  return slot;
}

function generate(next, model) {
  const roll = next();
  const held = [0, 1].filter(i => model.held[i]);
  if (roll < 0.45) return { kind: "reserve", role: next() < 0.5 ? "main" : "helper" };
  if (roll < 0.75 && held.length) return { kind: "release", slot: held[Math.floor(next() * held.length)] };
  if (roll < 0.87) return { kind: "stop" };
  return { kind: "reset" };
}

const ops = [{ kind: "reserve", role: "main" }, { kind: "reserve", role: "helper" }, { kind: "stop" }, { kind: "reset" },
  { kind: "release", slot: 0 }, { kind: "release", slot: 1 }];
const allowed = model => ops.filter(op => op.kind !== "release" || model.held[op.slot]);

// The shortest operation path from an empty gate to every state the rules allow.
function reachable() {
  const paths = new Map(), queue = [[{ stopped: false, held: [null, null] }, []]];
  while (queue.length) {
    const [model, path] = queue.shift(), key = JSON.stringify(model);
    if (paths.has(key)) continue;
    paths.set(key, { model, path });
    for (const op of allowed(model)) {
      const after = structuredClone(model);
      step(after, op);
      queue.push([after, [...path, op]]);
    }
  }
  return [...paths.values()];
}

function check(label, nextOp) {
  for (const file of [files.stop, ...files.slots]) rmSync(file, { force: true });
  const model = { stopped: false, held: [null, null] }, leases = [null, null], trace = [];
  for (let op; (op = nextOp(model)); ) {
    const expected = step(model, op), actual = act(leases, op);
    trace.push(JSON.stringify(op) + " -> " + JSON.stringify(actual));
    const where = label + "\n  " + trace.join("\n  ");
    assert.equal(actual, expected, where);
    assert.deepEqual(files.slots.map(f => existsSync(f)), model.held.map(Boolean), where);
    assert.equal(existsSync(files.stop), model.stopped, where);
  }
}

const sequence = (seed, length = 20) => {
  const next = random(seed);
  let n = 0;
  return model => n++ < length && generate(next, model);
};

test("every reachable state and operation keeps the gate equal to its rules", t => {
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const states = reachable();
  // Stopped or not, slot 1 empty or main, slot 2 empty, main or helper.
  assert.equal(states.length, 12);
  for (const { model, path } of states)
    for (const op of allowed(model)) {
      const steps = [...path, op];
      check("from " + JSON.stringify(model) + " apply " + JSON.stringify(op), () => steps.shift());
    }
});

test("seeded random sequences keep the gate equal to its rules", () => {
  const fixed = process.env.USAGE_PROPERTY_SEED;
  for (const seed of fixed ? [Number(fixed)] : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) check("seed " + seed, sequence(seed));
});
