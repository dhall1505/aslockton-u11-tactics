import { createHash } from "node:crypto";
import { copyFile, mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FRAMES } from "./js/frames.js";

const root = path.dirname(fileURLToPath(import.meta.url));
const site = path.join(root, "_site");

function esc(value) {
  return String(value).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
}

const shell = `<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{{TITLE}}</title>
<meta name="description" content="{{DESC}}">
<meta name="theme-color" content="#3a6ea5">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="AOFC U11">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<link rel="icon" href="assets/favicon-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="assets/apple-touch-icon.png" sizes="180x180">
<link rel="manifest" href="manifest.webmanifest">
<link rel="stylesheet" href="css/styles.css">
</head>
<body data-screen="{{SCREEN}}" data-id="{{ID}}">
<div id="app"><p class="boot">Loading the Cranmers board…</p></div>
<noscript><p class="boot">This board needs JavaScript for the moving pitches. Open it once on Wi-Fi and it will work offline after that.</p></noscript>
<script type="module" src="js/app.js"></script>
</body>
</html>
`;

async function pages() {
  const coaching = JSON.parse(await readFile(path.join(root, "content/coaching.json"), "utf8"));
  const narration = JSON.parse(await readFile(path.join(root, "content/narration.json"), "utf8"));
  const desc = "Aslockton & Orston FC under-11s, The Cranmers. 3-2-1 jobs and restarts for the Nottinghamshire Youth Football League.";
  const list = [
    { file: "index.html", title: "Aslockton & Orston FC U11 · The Cranmers", screen: "home", id: "", desc },
    { file: "roles.html", title: "Jobs · Aslockton & Orston FC U11", screen: "roles", id: "", desc },
  ];
  for (const role of coaching.roles) {
    list.push({ file: role.file, title: role.title + " · Aslockton & Orston FC U11", screen: "role", id: role.id, desc: role.job });
  }
  list.push({ file: "set-pieces.html", title: "Set pieces · Aslockton & Orston FC U11", screen: "set-pieces", id: "", desc });
  for (const piece of coaching.setPieces) {
    list.push({ file: piece.file, title: piece.title + " · Aslockton & Orston FC U11", screen: "set-piece", id: piece.id, desc: piece.summary });
  }
  list.push({
    file: "goal-kicks.html",
    title: "Goal kicks & keeper distribution · Aslockton & Orston FC U11",
    screen: "goal-kicks",
    id: "",
    desc: coaching.goalKicks.summary,
  });
  list.push({ file: "rules.html", title: "5 golden rules · Aslockton & Orston FC U11", screen: "rules", id: "", desc });
  list.push({ file: "sheet.html", title: "Printable sheet · Aslockton & Orston FC U11", screen: "sheet", id: "", desc });
  list.push({ file: "404.html", title: "Page not found · Aslockton & Orston FC U11", screen: "missing", id: "", desc });

  for (const anim of narration.animations) {
    if (!FRAMES[anim.id]) throw new Error("No frames for " + anim.id);
    anim.steps.forEach((step, index) => {
      if (step.n !== index + 1) throw new Error(anim.id + " step n out of order");
      if (!FRAMES[anim.id][step.keyframe]) throw new Error("Missing keyframe " + anim.id + " " + step.keyframe);
    });
  }
  return { list, narration };
}

async function writeHtml(list) {
  for (const page of list) {
    const html = shell
      .replaceAll("{{TITLE}}", esc(page.title))
      .replaceAll("{{DESC}}", esc(page.desc))
      .replaceAll("{{SCREEN}}", page.screen)
      .replaceAll("{{ID}}", page.id);
    await writeFile(path.join(root, page.file), html);
  }
}

function scriptsText(narration) {
  const lines = [
    "Aslockton & Orston FC U11 — narration scripts",
    "Source of truth: content/narration.json",
    "Record one MP3 per step, British English coach voice, kid-friendly.",
    "Per-step files are preferred. A single audio/<id>.mp3 is the optional full-file fallback.",
    "Do not record audio/_range-probe.mp3 — that silent file only checks offline playback.",
    "",
  ];
  const expected = [
    "Per-step files (preferred). n starts at 1 and matches content/narration.json.",
    "Optional full take: audio/<id>.mp3 (same words, in order, no extra intro).",
    "",
  ];
  for (const anim of narration.animations) {
    lines.push("# " + anim.id + " — " + anim.title);
    expected.push("# " + anim.id + " — " + anim.title);
    expected.push("audio/" + anim.id + ".mp3");
    for (const step of anim.steps) {
      const file = "audio/" + anim.id + "-" + step.n + ".mp3";
      lines.push("# " + file);
      lines.push(step.say);
      lines.push("");
      expected.push(file);
    }
    lines.push("");
  }
  return { scripts: lines.join("\n"), expected: expected.join("\n") + "\n" };
}

async function walk(dir, base = dir) {
  const out = [];
  for (const name of await readdir(dir)) {
    const full = path.join(dir, name);
    const rel = path.relative(base, full).split(path.sep).join("/");
    const info = await stat(full);
    if (info.isDirectory()) out.push(...(await walk(full, base)));
    else out.push(rel);
  }
  return out;
}

const APEX_DOMAIN = "aofc-tactics.co.uk";

async function publishCname() {
  const body = APEX_DOMAIN + "\n";
  await writeFile(path.join(root, "CNAME"), body);
  await writeFile(path.join(site, "CNAME"), body);
  const published = (await readFile(path.join(site, "CNAME"), "utf8")).trim();
  if (published !== APEX_DOMAIN) throw new Error("Published CNAME is " + published);
}

async function copySite() {
  await rm(site, { recursive: true, force: true });
  await mkdir(site, { recursive: true });
  const skip = new Set([".git", ".github", "_site", "node_modules", "tests", "src", "build.mjs"]);
  for (const name of await readdir(root)) {
    if (skip.has(name) || name.startsWith(".")) {
      if (name === ".nojekyll") await copyFile(path.join(root, name), path.join(site, name));
      continue;
    }
    if (name.endsWith(".md") || name === "package.json" || name === "package-lock.json") continue;
    const from = path.join(root, name);
    const info = await stat(from);
    if (info.isDirectory()) {
      await copyDir(from, path.join(site, name));
    } else {
      await copyFile(from, path.join(site, name));
    }
  }
}

async function copyDir(from, to) {
  await mkdir(to, { recursive: true });
  for (const name of await readdir(from)) {
    const src = path.join(from, name);
    const dest = path.join(to, name);
    const info = await stat(src);
    if (info.isDirectory()) await copyDir(src, dest);
    else await copyFile(src, dest);
  }
}

const runtime = `
self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    for (const rel of URLS) {
      const abs = new URL(rel, self.registration.scope).href;
      const res = await fetch(abs, { cache: "reload" });
      if (!res.ok) throw new Error("Missing " + rel + " (" + res.status + ")");
      const type = contentType(new URL(abs), res.headers.get("Content-Type"));
      const body = await res.arrayBuffer();
      await cache.put(abs, new Response(body, {
        status: 200,
        headers: { "Content-Type": type, "Accept-Ranges": "bytes" },
      }));
    }
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith("aofc-u11-") && key !== CACHE).map((key) => caches.delete(key)));
    await self.clients.claim();
    const clients = await self.clients.matchAll({ type: "window" });
    for (const client of clients) client.postMessage({ type: "OFFLINE_READY" });
  })());
});

function contentType(url, header) {
  const path = url.pathname;
  if (path.endsWith(".mp3")) return "audio/mpeg";
  if (header && !/octet-stream|text\\/plain/.test(header)) return header.split(";")[0];
  if (path.endsWith(".html")) return "text/html; charset=utf-8";
  if (path.endsWith(".css")) return "text/css; charset=utf-8";
  if (path.endsWith(".js")) return "text/javascript; charset=utf-8";
  if (path.endsWith(".json")) return "application/json; charset=utf-8";
  if (path.endsWith(".webmanifest")) return "application/manifest+json";
  if (path.endsWith(".svg")) return "image/svg+xml";
  if (path.endsWith(".png")) return "image/png";
  if (path.endsWith(".webp")) return "image/webp";
  if (path.endsWith(".jpg") || path.endsWith(".jpeg")) return "image/jpeg";
  if (path.endsWith(".woff2")) return "font/woff2";
  if (path.endsWith(".ico")) return "image/x-icon";
  return header || "application/octet-stream";
}

async function fromCache(url) {
  const cache = await caches.open(CACHE);
  let hit = await cache.match(url.href);
  if (hit) return hit;
  if (url.pathname.endsWith("/")) return cache.match(new URL("index.html", url).href);
  return null;
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith("/sw.js")) return;
  const range = req.headers.get("range");
  if (range) {
    event.respondWith(serveRange(url, range));
    return;
  }
  event.respondWith(serve(req, url));
});

async function serve(req, url) {
  const cached = await fromCache(url);
  if (cached) return cached;
  try {
    const fresh = await fetch(req);
    if (fresh.ok && fresh.type === "basic") {
      const cache = await caches.open(CACHE);
      await cache.put(url.href, fresh.clone());
    }
    return fresh;
  } catch (error) {
    if (req.mode === "navigate") {
      const home = await fromCache(new URL("./index.html", self.registration.scope));
      if (home) return home;
    }
    return new Response("Offline", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }
}

async function serveRange(url, range) {
  const cache = await caches.open(CACHE);
  let cached = await cache.match(url.href);
  if (!cached) {
    try {
      const fresh = await fetch(url.href);
      if (!fresh.ok) return fresh;
      const buf = await fresh.arrayBuffer();
      cached = new Response(buf, {
        status: 200,
        headers: {
          "Content-Type": contentType(url, fresh.headers.get("Content-Type")),
          "Accept-Ranges": "bytes",
        },
      });
      await cache.put(url.href, cached.clone());
    } catch (error) {
      return new Response(null, { status: 404 });
    }
  }
  const buf = await cached.arrayBuffer();
  return self.rangeResponse(buf, range, contentType(url, cached.headers.get("Content-Type")));
}
`;

async function main() {
  const { list, narration } = await pages();
  await writeHtml(list);
  const written = scriptsText(narration);
  await writeFile(path.join(root, "audio/SCRIPTS.txt"), written.scripts);
  await writeFile(path.join(root, "audio/EXPECTED.txt"), written.expected);
  await copySite();
  await publishCname();
  const publishedFiles = await walk(site);
  const rooted = publishedFiles.filter((rel) => /aslockton-u11-tactics/.test(rel));
  if (rooted.length) throw new Error("Unexpected project-path files: " + rooted.join(", "));
  for (const rel of publishedFiles) {
    if (!/\.(html|js|css|webmanifest|json)$/.test(rel)) continue;
    const text = await readFile(path.join(site, rel), "utf8");
    if (text.includes("/aslockton-u11-tactics/")) {
      throw new Error(rel + " still points at /aslockton-u11-tactics/");
    }
  }
  const files = (await walk(site)).filter((rel) => rel !== "sw.js" && rel !== "precache-manifest.json").sort();
  const urls = ["./"];
  for (const rel of files) urls.push("./" + rel);
  const manifest = { generated: true, files: urls.filter((url) => url !== "./") };
  const manifestText = JSON.stringify(manifest, null, 2) + "\n";
  await writeFile(path.join(site, "precache-manifest.json"), manifestText);
  await writeFile(path.join(root, "precache-manifest.json"), manifestText);
  urls.push("./precache-manifest.json");

  const hash = createHash("sha256");
  for (const rel of [...files, "precache-manifest.json"].sort()) {
    hash.update(rel);
    hash.update(await readFile(path.join(site, rel)));
  }
  const version = hash.digest("hex").slice(0, 12);
  const rangeSrc = await readFile(path.join(root, "js/range-response.js"), "utf8");
  const sw =
    "/* Generated by build.mjs. Do not edit. Cache aofc-u11-" + version + " */\n" +
    rangeSrc + "\n" +
    "const CACHE = " + JSON.stringify("aofc-u11-" + version) + ";\n" +
    "const URLS = " + JSON.stringify(urls) + ";\n" +
    runtime;
  await writeFile(path.join(site, "sw.js"), sw);
  await writeFile(path.join(root, "sw.js"), sw);
  console.log("Built " + list.length + " pages, " + urls.length + " precache urls, cache aofc-u11-" + version);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
