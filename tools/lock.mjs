// One heavy job at a time (GPU, browser timing), across every worktree on this machine.
// A loopback bind is atomic and the OS releases it even when a run is killed.
//
//   node tools/agent/lock.mjs npm run bench      waits for the slot, then runs the command
//   import { acquireLock } from "./lock.mjs"     hold it inside a script; call the result to release
import { spawn } from "node:child_process";
import { connect, createServer } from "node:net";
import { resolve } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { fileURLToPath } from "node:url";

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

export async function acquireLock(port = 47382, timeout = 30 * 60_000) {
  const start = Date.now();
  let announced = false;
  let quickTries = 5;
  for (;;) {
    const waiters = new Set();
    const server = createServer((socket) => {
      waiters.add(socket);
      socket.on("error", () => {}).on("close", () => waiters.delete(socket));
      socket.resume().unref();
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
      const now = Date.now();
      const pause = Math.min(1000, start + timeout - now);
      if (pause <= 0) throw Error(`Slot busy on 127.0.0.1:${port}. Check the active run before retrying.`);
      if (!announced) console.log(`Waiting for the local slot on port ${port}`);
      announced = true;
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
  const command = process.argv.slice(2).join(" ");
  if (!command) {
    console.error("usage: lock.mjs <command>");
    process.exit(2);
  }
  await acquireLock();
  // Asynchronous on purpose: the event loop must stay alive to hold the port.
  spawn(command, { shell: true, stdio: "inherit" }).on("exit", (code) => process.exit(code ?? 1));
}
