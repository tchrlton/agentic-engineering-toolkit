// Pixel comparison of two folders of same-named PNG screenshots, with an overlay per changed frame.
// Uses the project's own Playwright (@playwright/test or playwright) to decode both sides identically.
//
//   node tools/agent/compare-frames.mjs <before-folder> <after-folder> <new-output-folder>
//
// Exit 0: identical. Exit 1: something changed (see stats.json and the overlays). Exit 2: cannot compare.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import * as zlib from "node:zlib";

// Only handle plain, non-interlaced 8-bit RGB(A) PNGs here. Leave other formats,
// metadata, large canvases and damaged input to the browser as usual.
function intactPngPixels(png) {
  if (!zlib.crc32 || png.length < 33 || !png.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))) return null;
  const width = png.readUInt32BE(16), height = png.readUInt32BE(20);
  if (!width || !height || width > 8192 || height > 8192 || width * height > 16 * 1024 * 1024) return null;
  if (png.readUInt32BE(8) !== 13 || png.toString("latin1", 12, 16) !== "IHDR") return null;
  if (png[24] !== 8 || ![2, 6].includes(png[25]) || png[26] || png[27] || png[28]) return null;
  const data = [];
  for (let at = 8; at + 12 <= png.length; ) {
    const end = at + 12 + png.readUInt32BE(at);
    if (end > png.length || zlib.crc32(png.subarray(at + 4, end - 4)) !== png.readUInt32BE(end - 4)) return null;
    const type = png.toString("latin1", at + 4, at + 8);
    if (type === "IEND" && end === png.length && end === at + 12 && data.length) {
      // CRCs alone cannot tell us whether the compressed scanlines are readable.
      const stride = width * (png[25] === 6 ? 4 : 3) + 1;
      try {
        const rows = zlib.inflateSync(Buffer.concat(data), { maxOutputLength: stride * height });
        if (rows.length !== stride * height) return null;
        for (let i = 0; i < rows.length; i += stride) if (rows[i] > 4) return null;
        return width * height;
      } catch {
        return null;
      }
    }
    if (at !== 8) {
      if (type !== "IDAT") return null;
      data.push(png.subarray(at + 8, end - 4));
    }
    at = end;
  }
  return null;
}

// `page` is a Playwright page, or a function returning one that is called only when a frame needs the browser.
// `expected` optionally maps a frame name to the [x, y, w, h] region
// allowed to change; pixels outside it are counted and a before/after/difference crop is returned.
export async function compareFrames(page, previous, frames, expected) {
  const stats = Object.create(null);
  const maps = Object.create(null);
  const crops = Object.create(null);
  let ready;
  for (const [name, png] of Object.entries(frames)) {
    const before = readFileSync(previous + "/" + name + ".png");
    const pixels = before.equals(png) ? intactPngPixels(png) : null;
    if (pixels) {
      // Same keys and order as the browser path reports for identical images.
      stats[name] = { pixels, changed: 0, over4: 0, max: 0, ...(expected && { outside: 0 }) };
      continue;
    }
    ready ??= typeof page === "function" ? await page() : page;
    const { counts, map, crop } = await ready.evaluate(
      async ([left, right, region, detail]) => {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        async function decode(data) {
          const image = new Image();
          image.src = "data:image/png;base64," + data;
          await image.decode();
          canvas.width = image.width;
          canvas.height = image.height;
          ctx.drawImage(image, 0, 0);
          return ctx.getImageData(0, 0, canvas.width, canvas.height);
        }
        const a = await decode(left);
        const b = await decode(right);
        if (a.width !== b.width || a.height !== b.height) throw Error("PNG dimensions differ");
        const counts = { pixels: b.width * b.height, changed: 0, over4: 0, max: 0 };
        let x0 = b.width,
          y0 = b.height,
          x1 = -1,
          y1 = -1;
        counts.outside = 0;
        const rgb = b.data;
        for (let i = 0; i < rgb.length; i += 4) {
          const delta = Math.max(
            Math.abs(a.data[i] - rgb[i]),
            Math.abs(a.data[i + 1] - rgb[i + 1]),
            Math.abs(a.data[i + 2] - rgb[i + 2]),
            Math.abs(a.data[i + 3] - rgb[i + 3]),
          );
          if (delta) {
            counts.changed++;
            const x = (i / 4) % b.width,
              y = Math.floor(i / 4 / b.width);
            x0 = Math.min(x0, x);
            y0 = Math.min(y0, y);
            x1 = Math.max(x1, x);
            y1 = Math.max(y1, y);
            if (
              !region ||
              x < region[0] ||
              y < region[1] ||
              x >= region[0] + region[2] ||
              y >= region[1] + region[3]
            )
              counts.outside++;
            if (delta > 4) counts.over4++;
            counts.max = Math.max(delta, counts.max);
            rgb[i] = 255;
            rgb[i + 1] = delta > 4 ? 75 : 214;
            rgb[i + 2] = 70;
            rgb[i + 3] = 255;
          } else {
            rgb[i] *= 0.4;
            rgb[i + 1] *= 0.4;
            rgb[i + 2] *= 0.4;
          }
        }
        if (!detail) delete counts.outside;
        if (!counts.changed) return { counts };
        ctx.putImageData(b, 0, 0);
        const map = canvas.toDataURL().split(",")[1];
        if (!detail) return { counts, map };
        const w = x1 - x0 + 1,
          h = y1 - y0 + 1;
        counts.box = [x0, y0, w, h];
        const diff = ctx.getImageData(x0, y0, w, h);
        const after = await decode(right);
        canvas.width = w * 3;
        canvas.height = h;
        ctx.putImageData(a, -x0, -y0);
        ctx.putImageData(after, w - x0, -y0, x0, y0, w, h);
        ctx.putImageData(diff, w * 2, 0);
        return { counts, map, crop: canvas.toDataURL().split(",")[1] };
      },
      [before.toString("base64"), png.toString("base64"), expected?.[name], !!expected],
    );
    stats[name] = counts;
    if (crop) crops[name] = Buffer.from(crop, "base64");
    if (map) maps[name] = Buffer.from(map, "base64");
  }
  return { stats, maps, crops };
}

function loadPlaywright() {
  const require = createRequire(join(process.cwd(), "package.json"));
  for (const name of ["@playwright/test", "playwright"]) {
    try {
      return require(name).chromium;
    } catch (error) {
      if (error.code !== "MODULE_NOT_FOUND") throw error;
    }
  }
  throw Error("Install Playwright in this project first.");
}

async function main([before, after, out, ...extra]) {
  if (!out || extra.length) throw Error("usage: compare-frames.mjs <before-folder> <after-folder> <new-output-folder>");
  // Evidence is never overwritten.
  if (existsSync(out)) throw Error(out + " already exists. Choose a fresh folder.");
  const pngs = (dir) => readdirSync(dir).filter((f) => f.endsWith(".png")).map((f) => f.slice(0, -4)).sort();
  const names = pngs(after);
  if (!names.length || JSON.stringify(names) !== JSON.stringify(pngs(before))) throw Error("Both folders need the same PNG file names.");
  const frames = Object.fromEntries(names.map((name) => [name, readFileSync(join(after, name + ".png"))]));
  let browser;
  try {
    const { stats, maps } = await compareFrames(async () => {
      browser = await loadPlaywright().launch();
      return browser.newPage();
    }, before, frames);
    mkdirSync(out, { recursive: true });
    writeFileSync(join(out, "stats.json"), JSON.stringify(stats, null, 2) + "\n");
    for (const [name, png] of Object.entries(maps)) writeFileSync(join(out, name + ".png"), png);
    console.table(stats);
    return Object.keys(maps).length ? 1 : 0;
  } finally {
    await browser?.close();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = await main(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}
