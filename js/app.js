import { FRAMES, LINKS, ROSTER, SHAPES } from "./frames.js";
import { createBoard } from "./pitch.js";
import { mountPlayer } from "./engine.js";
import { startOffline } from "./offline.js";

const NAV = [
  { href: "index.html", id: "home", label: "Home" },
  { href: "roles.html", id: "roles", label: "Jobs" },
  { href: "set-pieces.html", id: "set-pieces", label: "Set pieces" },
  { href: "rules.html", id: "rules", label: "Rules" },
  { href: "sheet.html", id: "sheet", label: "Sheet" },
];

function esc(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[ch]));
}

function tabFor(screen) {
  if (screen === "role" || screen === "roles") return "roles";
  if (screen === "set-piece" || screen === "set-pieces" || screen === "goal-kicks") return "set-pieces";
  if (screen === "rules") return "rules";
  if (screen === "sheet") return "sheet";
  return "home";
}

let coaching = null;
const narration = new Map();
const cleanups = [];

function anim(id) {
  const found = narration.get(id);
  if (!found) throw new Error("Missing narration " + id);
  return found;
}

function renderHeader(screen) {
  const header = document.createElement("header");
  header.className = "site-header";
  const current = tabFor(screen);
  header.innerHTML =
    '<a class="brand" href="index.html">' +
    '<picture><source srcset="assets/badge.webp" type="image/webp">' +
    '<img src="assets/badge.png" width="48" height="48" alt="Aslockton & Orston Football Club badge. The Cranmers, established 2000."></picture>' +
    "<span><strong>Aslockton &amp; Orston FC</strong><small>U11 · The Cranmers</small></span></a>" +
    '<p id="offline-status" class="net" data-state="loading">Downloading…</p>' +
    '<nav class="desktop-nav" aria-label="Pages">' +
    NAV.map((item) => {
      const on = item.id === current ? ' aria-current="page"' : "";
      return '<a href="' + item.href + '"' + on + ">" + item.label + "</a>";
    }).join("") +
    "</nav>";
  return header;
}

function renderFooter() {
  const footer = document.createElement("footer");
  footer.className = "site-footer";
  footer.innerHTML =
    "<p>Aslockton &amp; Orston Football Club · The Cranmers · Est. 2000</p>" +
    "<p>Nottinghamshire Youth Football League · Under-11 · 7v7</p>" +
    '<p><a href="index.html#offline">How to use offline on iPad</a></p>';
  return footer;
}

function renderTabs(screen) {
  const nav = document.createElement("nav");
  nav.className = "tabbar";
  nav.setAttribute("aria-label", "Pages");
  const current = tabFor(screen);
  nav.innerHTML = NAV.map((item) => {
    const on = item.id === current ? ' aria-current="page"' : "";
    return '<a href="' + item.href + '"' + on + "><span>" + item.label + "</span></a>";
  }).join("");
  return nav;
}

function pager(list, index, extra) {
  const prev = list[index - 1];
  const next = list[index + 1];
  const row = document.createElement("p");
  row.className = "pager";
  if (prev) row.innerHTML += '<a class="text-btn" href="' + prev.file + '">← ' + esc(prev.title) + "</a>";
  if (next) row.innerHTML += '<a class="text-btn" href="' + next.file + '">' + esc(next.title) + " →</a>";
  if (extra) row.innerHTML += extra;
  return row;
}

function doDont(dos, donts, dontTitle = "Don't") {
  const wrap = document.createElement("div");
  wrap.className = "splits";
  wrap.innerHTML =
    '<section class="do"><h2>Do</h2><ul>' + dos.map((item) => "<li>" + esc(item) + "</li>").join("") + "</ul></section>" +
    '<section class="dont"><h2>' + esc(dontTitle) + "</h2><ul>" + donts.map((item) => "<li>" + esc(item) + "</li>").join("") + "</ul></section>";
  return wrap;
}

function mountAnim(parent, id) {
  const host = document.createElement("div");
  parent.append(host);
  const player = mountPlayer(host, anim(id), FRAMES[id]);
  cleanups.push(player);
  return host;
}

function home(main) {
  main.innerHTML =
    '<div class="home-grid"><div class="home-copy">' +
    '<p class="eyebrow">Nottinghamshire Youth Football League · 7v7</p>' +
    "<h1>Stay close. Play forward.</h1>" +
    "<p class=\"lede\">Seven players. One shape. Safe in our third, then a forward pass to the striker. We don't need fancy football. Everyone just needs to know their job.</p>" +
    '<ul class="chips">' +
    "<li>7v7</li><li>No offside</li><li>No heading</li><li>Kick-ins</li><li>Retreat line</li>" +
    "</ul>" +
    '<div class="shape-toggle" role="group" aria-label="Team shape">' +
    '<button type="button" data-shape="without" aria-pressed="true">Without the ball</button>' +
    '<button type="button" data-shape="with" aria-pressed="false">With the ball</button>' +
    "</div>" +
    '<p class="shape-note" id="shape-note"></p>' +
    '<p class="hint">Tap a player. Left and right are as we look up the pitch.</p>' +
    '</div><div class="pitch-slot" id="home-pitch"></div></div>' +
    '<div class="job-list" id="job-list"></div>' +
    '<section class="link-cards">' +
    '<a class="card" href="set-pieces.html"><strong>Set pieces</strong><span>Kick-ins and corners. One safe pass, then forward. Two stay home.</span></a>' +
    '<a class="card" href="goal-kicks.html"><strong>Goal kicks &amp; keeper</strong><span>On the floor, to a wide player, then forward. No big kicks.</span></a>' +
    '<a class="card" href="rules.html"><strong>5 golden rules</strong><span>Stay in your area. Stay close. Safe, then forward.</span></a>' +
    '<a class="card" href="sheet.html"><strong>Printable sheet</strong><span>One page for the kit bag.</span></a>' +
    "</section>" +
    '<section class="panel" id="offline"><h2>How to use offline on iPad</h2>' +
    "<p>The training ground often has no signal. Save the board on the iPad before you leave.</p>" +
    "<ol>" +
    "<li>Connect to Wi-Fi or a phone hotspot once.</li>" +
    "<li>Open this site and wait until it says <strong>Available offline</strong>.</li>" +
    "<li>Tap the Share button, then <strong>Add to Home Screen</strong>.</li>" +
    "<li>Next time, open <strong>AOFC U11 Tactics</strong> from the home screen. The pictures, the jobs, and the coach voice all play with no signal.</li>" +
    "</ol></section>" +
    '<section class="panel"><h2>The squad</h2>' +
    "<p>Eleven players. The goalkeeper stays in goal all game. The other ten share the six outfield spots, and four subs rotate. If you come on, take that player's job straight away.</p>" +
    "<p>We play <strong>3-2-1</strong>. Three defenders, two midfielders close together (Shield a little deeper, Link a little closer to the striker), and one striker who stays high. No offside, so the striker can wait in front of their last defender.</p></section>";

  const slot = main.querySelector("#home-pitch");
  const board = createBoard(slot, { links: LINKS });
  const note = main.querySelector("#shape-note");
  const notes = {
    without: "Without the ball. Back three, narrow and compact. Shield and Link stay close. The striker is still the highest player, but near enough to reach. Get behind the ball.",
    with: "With the ball. The wide defenders step out, the centre defender stays in the middle, and the team moves up together. Gaps stay short. Then we play forward.",
  };
  let shape = "without";
  const paint = (animate) => {
    board.set(SHAPES[shape], { animate });
    note.textContent = notes[shape];
    main.querySelectorAll(".shape-toggle button").forEach((btn) => {
      btn.setAttribute("aria-pressed", btn.dataset.shape === shape ? "true" : "false");
    });
  };
  paint(false);
  main.querySelector(".shape-toggle").addEventListener("click", (event) => {
    const btn = event.target.closest("button");
    if (!btn) return;
    shape = btn.dataset.shape;
    paint(true);
  });

  const list = main.querySelector("#job-list");
  list.innerHTML = ROSTER.map((player) => {
    const role = coaching.roles.find((item) => item.id === player.id);
    return (
      '<a href="' + player.file + '"><span class="code">' + player.short + "</span><span><strong>" +
      esc(role.title) + "</strong><small>" + esc(role.job) + "</small></span></a>"
    );
  }).join("");
}

function rolesPage(main) {
  main.innerHTML = "<h1>Jobs</h1><p class=\"lede\">" + esc(coaching.motto) + " Tap your position.</p>";
  const list = document.createElement("div");
  list.className = "job-list";
  list.innerHTML = coaching.roles.map((role) =>
    '<a href="' + role.file + '"><span class="code">' + esc(role.short) + "</span><span><strong>" +
    esc(role.title) + "</strong><small>" + esc(role.job) + "</small></span></a>"
  ).join("");
  main.append(list);
}

function rolePage(main, id) {
  const role = coaching.roles.find((item) => item.id === id);
  if (!role) return missing(main);
  const index = coaching.roles.findIndex((item) => item.id === id);
  main.innerHTML =
    "<p class=\"eyebrow\">" + esc(role.short) + (role.nameNote ? " · " + esc(role.nameNote) : "") + "</p>" +
    "<h1>" + esc(role.title) + "</h1>" +
    "<p class=\"lede\">" + esc(role.job) + "</p>" +
    "<p class=\"motto\">" + esc(coaching.motto) + "</p>";
  mountAnim(main, id);
  const jobs = document.createElement("section");
  jobs.innerHTML = "<h2>Your jobs</h2><ol class=\"jobs\">" +
    role.responsibilities.map((item) => "<li>" + esc(item) + "</li>").join("") + "</ol>";
  main.append(jobs, doDont(role.dos, role.donts));
  if (id === "gk") {
    const more = document.createElement("p");
    more.className = "pager";
    more.innerHTML = '<a class="text-btn" href="goal-kicks.html">Goal kicks &amp; keeper distribution →</a>';
    main.append(more);
  }
  main.append(pager(coaching.roles, index));
}

function setList(main) {
  main.innerHTML =
    "<h1>Set pieces</h1>" +
    "<p class=\"lede\">Corners are kick-ins in our league. One safe pass, then forward. Two players stay home so a counter doesn't walk in.</p>";
  const cards = document.createElement("div");
  cards.className = "link-cards";
  cards.innerHTML = coaching.setPieces.map((item) =>
    '<a class="card" href="' + item.file + '"><strong>' + esc(item.title) + "</strong><span>" + esc(item.summary) + "</span></a>"
  ).join("") +
    '<a class="card card-accent" href="goal-kicks.html"><strong>' + esc(coaching.goalKicks.title) + "</strong><span>" +
    esc(coaching.goalKicks.summary) + "</span></a>";
  main.append(cards);
}

function setPage(main, id) {
  const item = coaching.setPieces.find((piece) => piece.id === id);
  if (!item) return missing(main);
  const index = coaching.setPieces.findIndex((piece) => piece.id === id);
  main.innerHTML = "<h1>" + esc(item.title) + "</h1><p class=\"lede\">" + esc(item.summary) + "</p>";
  mountAnim(main, id);
  const points = document.createElement("section");
  points.innerHTML = "<h2>Coaching points</h2><ol class=\"jobs\">" +
    item.points.map((point) => "<li>" + esc(point) + "</li>").join("") + "</ol>";
  main.append(points);
  const list = coaching.setPieces.map((piece) => ({ title: piece.title, file: piece.file }));
  if (index === list.length - 1) {
    main.append(pager(list, index, '<a class="text-btn" href="goal-kicks.html">Goal kicks →</a>'));
  } else {
    main.append(pager(list, index));
  }
}

function goalPage(main) {
  main.innerHTML =
    "<h1>" + esc(coaching.goalKicks.title) + "</h1>" +
    "<p class=\"lede\">" + esc(coaching.goalKicks.intro) + "</p>";
  for (const item of coaching.goalKicks.items) {
    const section = document.createElement("section");
    section.className = "anim-block";
    section.innerHTML = "<h2>" + esc(item.title) + "</h2><p>" + esc(item.blurb) + "</p>";
    main.append(section);
    mountAnim(section, item.id);
  }
  const safe = document.createElement("section");
  safe.innerHTML = "<h2>Safe in our third</h2>";
  safe.append(doDont(coaching.goalKicks.dos, coaching.goalKicks.donts, "Don't"));
  main.append(safe);
}

function rulesPage(main) {
  main.innerHTML = "<h1>Our 5 golden rules</h1><p class=\"lede\">" + esc(coaching.motto) + " If the game feels messy, come back to these.</p>";
  const list = document.createElement("ol");
  list.className = "rules";
  list.innerHTML = coaching.rules.map((rule) =>
    "<li><h2>" + esc(rule.title) + "</h2><p>" + esc(rule.text) + "</p></li>"
  ).join("");
  const format = document.createElement("section");
  format.className = "panel";
  format.innerHTML = "<h2>Rules of our games</h2><ul>" +
    coaching.format.map((line) => "<li>" + esc(line) + "</li>").join("") + "</ul>";
  const end = document.createElement("p");
  end.className = "lede";
  end.textContent = "Know your job, stay close, play forward. That's our football.";
  main.append(list, format, end);
}

function sheetPage(main) {
  const printBar = document.createElement("p");
  printBar.className = "no-print pager";
  printBar.innerHTML = '<button type="button" class="play-btn" id="print-sheet">Print this sheet</button>';
  const sheet = document.createElement("article");
  sheet.className = "sheet";
  const positions = coaching.sheetLines.positions.map((row) =>
    "<tr><th>" + esc(row[0]) + "</th><td>" + esc(row[1]) + "</td></tr>"
  ).join("");
  const restarts = coaching.sheetLines.restarts.map((row) =>
    "<li><strong>" + esc(row[0]) + ".</strong> " + esc(row[1]) + "</li>"
  ).join("");
  const rules = coaching.rules.map((rule) =>
    "<li><strong>" + rule.n + ". " + esc(rule.title) + ".</strong> " + esc(rule.text) + "</li>"
  ).join("");
  sheet.innerHTML =
    '<header class="sheet-head">' +
    '<img src="assets/badge.png" width="72" height="72" alt="Aslockton & Orston Football Club badge">' +
    "<div><p class=\"eyebrow\">The Cranmers · Est. 2000</p>" +
    "<h1>Aslockton &amp; Orston FC U11</h1>" +
    "<p>Nottinghamshire YEL · 7v7 · 3-2-1</p></div></header>" +
    '<p class="motto sheet-motto">' + esc(coaching.motto) + "</p>" +
    '<div class="sheet-grid">' +
    '<div class="formation" aria-label="3-2-1 shape, attacking up the page">' +
    '<p class="goal-tag">Their goal</p>' +
    '<div class="line"><span class="pill">ST Striker</span></div>' +
    '<div class="line"><span class="pill">LK Link</span></div>' +
    '<div class="line"><span class="pill">SH Shield</span></div>' +
    '<div class="line three"><span class="pill">LD</span><span class="pill">CD</span><span class="pill">RD</span></div>' +
    '<div class="line"><span class="pill">GK</span></div>' +
    '<p class="goal-tag">Our goal</p>' +
    "<p class=\"formation-note\">With the ball, LD and RD step wide and CD stays in. The team moves up together. Gaps stay short. Then play forward.</p></div>" +
    "<ol class=\"sheet-rules\">" + rules + "</ol></div>" +
    '<table class="sheet-table"><caption>Positions</caption><tbody>' + positions + "</tbody></table>" +
    "<ul class=\"sheet-restarts\">" + restarts + "</ul>" +
    "<p class=\"sheet-foot\">No offside · No heading · Kick-ins, including corners · Retreat line on goal kicks · Keeper stays on · Squad of 11, four subs rotate</p>";
  main.append(printBar, sheet);
  main.querySelector("#print-sheet").addEventListener("click", () => window.print());
}

function missing(main) {
  main.innerHTML = "<h1>That page isn't on the board</h1><p><a href=\"index.html\">Back to the shape</a></p>";
}

function fill(main, screen, id) {
  if (screen === "home") return home(main);
  if (screen === "roles") return rolesPage(main);
  if (screen === "role") return rolePage(main, id);
  if (screen === "set-pieces") return setList(main);
  if (screen === "set-piece") return setPage(main, id);
  if (screen === "goal-kicks") return goalPage(main);
  if (screen === "rules") return rulesPage(main);
  if (screen === "sheet") return sheetPage(main);
  return missing(main);
}

async function main() {
  const [narrationFile, coachingFile] = await Promise.all([
    fetch("content/narration.json"),
    fetch("content/coaching.json"),
  ]);
  if (!narrationFile.ok || !coachingFile.ok) throw new Error("content");
  const narrationJson = await narrationFile.json();
  coaching = await coachingFile.json();
  for (const item of narrationJson.animations) narration.set(item.id, item);

  const screen = document.body.dataset.screen || "home";
  const id = document.body.dataset.id || "";
  const app = document.getElementById("app");
  const header = renderHeader(screen);
  const page = document.createElement("main");
  page.id = "main";
  page.className = "main";
  const footer = renderFooter();
  const tabs = renderTabs(screen);
  app.replaceChildren(header, page, footer, tabs);
  fill(page, screen, id);
  startOffline(header.querySelector("#offline-status"));
  window.addEventListener("pagehide", () => {
    for (const player of cleanups) player.destroy();
  });
}

main().catch(() => {
  const app = document.getElementById("app");
  app.innerHTML = '<p class="boot">This page didn\'t load. If you are at the ground with no signal, connect to Wi-Fi once, open the site, and wait until it says Available offline.</p>';
});
