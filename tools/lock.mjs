// One heavy job at a time (GPU, browser timing), across every worktree on this machine.
// A loopback bind is atomic and the OS releases it even when a run is killed.
//
//   node tools/agent/lock.mjs npm run bench      waits for the slot, then runs the command
//   node tools/agent/lock.mjs "npm run build && npm run bench"
//   node tools/agent/lock.mjs --name="browser tests" npm run bench
//   node tools/agent/lock.mjs --who              says who holds the slot. Exit 0 only if it is free
//   import { acquireLock } from "./lock.mjs"     hold it inside a script; call the result to release
import { spawn } from "node:child_process";
import { connect, createServer } from "node:net";
import { basename, resolve } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { commandLine } from "./lib.mjs";

const PORT = 47382;

// Asks the process holding the port. A holder busy in synchronous work cannot answer.
// The holder ends its note with a newline and leaves the connection open for waiters.
export function lockHolder(port = PORT) {
  return new Promise((done) => {
    let text = "";
    const socket = connect({ host: "127.0.0.1", port });
    // A different listener can keep an idle timeout alive with a slow stream.
    const deadline = setTimeout(() => {
      text = "";
      socket.destroy();
    }, 1000);
    socket.on("error", () => {});
    socket.setEncoding("utf8").on("data", (s) => { if ((text += s).length > 300 || s.includes("\n")) socket.destroy(); });
    socket.on("close", () => {
      clearTimeout(deadline);
      done(text.replace(/\p{C}+/gu, " ").trim().slice(0, 300) || "a process that did not answer");
    });
  });
}

// The OS closes this connection when the holder releases or dies, so its end means "try again".
// Resolves true if the connection was really held, false if it was refused or dropped at once.
function watchHolder(port, ms) {
  return new Promise((done) => {
    let connected = Infinity;
    const socket = connect({ host: "127.0.0.1", port });
    const timer = setTimeout(() => socket.destroy(), ms);
    socket.on("connect", () => (connected = Date.now())).on("error", () => {});
    socket.on("close", () => {
      clearTimeout(timer);
      done(Date.now() - connected >= 30);
    });
    socket.resume(); // unread data would hide the close
  });
}

export async function acquireLock(port = PORT, timeout = 30 * 60_000, name = basename(process.cwd())) {
  const note = `${name.replace(/\p{C}+/gu, " ")} · pid ${process.pid} · since ${new Date().toISOString()}`;
  const start = Date.now();
  let announced = false;
  let quickTries = 5;
  for (;;) {
    const waiters = new Set();
    const server = createServer((socket) => {
      waiters.add(socket);
      socket.on("error", () => {}).on("close", () => waiters.delete(socket));
      socket.resume().unref();
      socket.write(note + "\n");
    });
    try {
      await new Promise((done, reject) => {
        server.once("error", reject);
        server.listen({ host: "127.0.0.1", port, exclusive: true }, done);
      });
      server.unref();
      return () => new Promise((done) => {
        server.close(done); // stop listening before waking anyone
        for (const socket of waiters) socket.resetAndDestroy(); // a reset leaves no TIME_WAIT on the port
      });
    } catch (error) {
      if (error.code !== "EADDRINUSE") throw error;
      if (Date.now() - start >= timeout) throw Error(`Slot busy on 127.0.0.1:${port}, held by ${await lockHolder(port)}. Check the active run before retrying.`);
      if (!announced) console.log(`Waiting for the local slot on port ${port}, held by ${await lockHolder(port)}`);
      announced = true;
      const now = Date.now();
      const pause = Math.max(0, Math.min(1000, start + timeout - now));
      if (await watchHolder(port, pause)) quickTries = 5;
      else {
        // Either the slot is changing hands, or the holder drops connections (an older copy, another service).
        // A few quick tries cover the first; the full pause keeps the second from spinning.
        const rest = Math.max(0, now + pause - Date.now());
        await wait(quickTries-- > 0 ? Math.min(25, rest) : rest);
      }
    }
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const name = args[0]?.startsWith("--name=") ? args.shift().slice(7).trim() : undefined;
  if (args[0] === "--who" && args.length === 1) {
    // Binding first, because Windows takes two seconds to refuse a connection to a free port.
    const held = await acquireLock(PORT, 0).then((release) => release(), (error) => error.message);
    console.log(held ?? "The slot is free");
    process.exit(held ? 1 : 0);
  }
  if (!args.length || args[0].startsWith("--") || name === "") {
    console.error("usage: lock.mjs [--name=\"what this is\"] <command>\n       lock.mjs --who");
    process.exit(2);
  }
  await acquireLock(PORT, undefined, name);
  // Asynchronous on purpose: the event loop must stay alive to hold the port.
  spawn(commandLine(args), { shell: true, stdio: "inherit" }).on("exit", (code) => process.exit(code ?? 1));
}
