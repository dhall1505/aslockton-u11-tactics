import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const PORT = 8765;
const BASE = "http://127.0.0.1:" + PORT + "/";
const OUT = "/opt/cursor/artifacts";

function fail(message) {
  console.error("FAIL", message);
  process.exitCode = 1;
}

const server = spawn("python3", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1"], {
  cwd: fileURLToPath(new URL("../_site/", import.meta.url)),
  stdio: ["ignore", "pipe", "pipe"],
});

async function waitForServer() {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(BASE);
      if (res.ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw new Error("server did not start");
}

const browser = await chromium.launch({
  executablePath: "/usr/local/bin/google-chrome",
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});

try {
  await waitForServer();
  await mkdir(OUT, { recursive: true });
  const phone = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    hasTouch: true,
  });
  const page = await phone.newPage();
  const logs = [];
  page.on("console", (msg) => {
    const text = msg.text();
    if (msg.type() === "error" && !/404/.test(text)) logs.push(text);
  });
  page.on("pageerror", (err) => logs.push(String(err)));

  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.waitForSelector("h1");
  await page.waitForSelector("#offline-status[data-state='ready']", { timeout: 20000 });
  const status = await page.locator("#offline-status").innerText();
  if (!status.includes("Available offline")) fail("status text: " + status);

  const players = await page.locator("#home-pitch a").count();
  if (players !== 7) fail("expected 7 pitch links, got " + players);
  await page.locator("#home-pitch").scrollIntoViewIfNeeded();
  await page.screenshot({ path: OUT + "/home-mobile.png" });

  await page.getByRole("button", { name: "With the ball" }).click();
  await page.waitForTimeout(800);
  const note = await page.locator("#shape-note").innerText();
  if (!/wide/i.test(note)) fail("shape note: " + note);

  await page.locator("#home-pitch a[href='striker.html']").click();
  await page.waitForSelector("h1");
  const title = await page.locator("h1").innerText();
  if (!/Striker/i.test(title)) fail("role title " + title);
  const caption = page.locator(".step-caption");
  const firstLine = await caption.innerText();
  if (firstLine.length < 20) fail("empty caption");
  await page.locator(".dots button").nth(1).click();
  await page.waitForTimeout(400);
  const secondLine = await caption.innerText();
  if (secondLine === firstLine) fail("step did not change caption");
  await page.locator(".play-btn").click();
  await page.waitForTimeout(300);
  const playLabel = await page.locator(".play-btn").innerText();
  if (playLabel !== "Pause") fail("play did not start: " + playLabel);
  await page.locator(".play-btn").click();
  await page.locator(".step-caption").scrollIntoViewIfNeeded();
  await page.screenshot({ path: OUT + "/role-striker.png" });

  await page.goto(BASE + "corner-attack.html", { waitUntil: "networkidle" });
  await page.locator(".dots button").nth(2).click();
  await page.waitForTimeout(900);
  const cornerCaption = await page.locator(".step-caption").innerText();
  if (!/striker/i.test(cornerCaption)) fail("corner caption: " + cornerCaption);
  await page.locator(".step-caption").scrollIntoViewIfNeeded();
  await page.screenshot({ path: OUT + "/setpiece-corner.png" });

  await page.goto(BASE + "goal-kicks.html", { waitUntil: "networkidle" });
  await page.locator(".step-caption").first().scrollIntoViewIfNeeded();
  await page.screenshot({ path: OUT + "/goal-kick.png" });
  const goalText = await page.locator("main").innerText();
  if (!/on the floor|Safe in our third|No long kicks/i.test(goalText)) fail("goal kick copy missing");
  if ((await page.locator(".player").count()) !== 4) fail("expected 4 goal-kick animations");

  await page.goto(BASE + "rules.html", { waitUntil: "networkidle" });
  if ((await page.locator(".rules li").count()) !== 5) fail("rules count");

  await page.goto(BASE + "sheet.html", { waitUntil: "networkidle" });
  if ((await page.locator(".sheet img").count()) < 1) fail("sheet badge missing");

  const desktop = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const desk = await desktop.newPage();
  await desk.goto(BASE, { waitUntil: "networkidle" });
  await desk.screenshot({ path: OUT + "/home-desktop.png" });
  await desktop.close();

  await phone.setOffline(true);
  await page.goto(BASE + "rules.html", { waitUntil: "domcontentloaded" });
  await page.waitForSelector("h1");
  const offlineTitle = await page.locator("h1").innerText();
  if (!/golden rules/i.test(offlineTitle)) fail("offline navigation failed: " + offlineTitle);
  const offlineStatus = await page.locator("#offline-status").innerText();
  if (!/Available offline|Downloading/i.test(offlineStatus)) fail("offline status " + offlineStatus);

  const ranged = await page.evaluate(async () => {
    const res = await fetch("audio/_range-probe.mp3", { headers: { Range: "bytes=0-15" } });
    const buf = await res.arrayBuffer();
    return {
      status: res.status,
      range: res.headers.get("content-range"),
      type: res.headers.get("content-type"),
      len: buf.byteLength,
    };
  });
  if (ranged.status !== 206 || ranged.len !== 16 || !/audio\/mpeg/.test(ranged.type || "")) {
    fail("range response " + JSON.stringify(ranged));
  }

  await page.evaluate(() => {
    const button = document.createElement("button");
    button.id = "probe-play";
    button.textContent = "probe";
    button.style.cssText = "position:fixed;top:8px;left:8px;z-index:100;min-height:48px";
    button.onclick = () => {
      const audio = new Audio("audio/_range-probe.mp3");
      audio.play().then(() => {
        window.__probeResult = { ok: true, duration: audio.duration };
        audio.pause();
      }).catch((error) => {
        window.__probeResult = { ok: false, name: error.name, message: error.message };
      });
    };
    document.body.append(button);
  });
  await page.click("#probe-play");
  await page.waitForFunction(() => window.__probeResult);
  const played = await page.evaluate(() => window.__probeResult);
  if (!played.ok) fail("offline audio play " + JSON.stringify(played));

  if (logs.length) {
    console.log("console errors:");
    for (const line of logs) console.log(line);
    fail("page errors");
  } else {
    console.log("browser ok", JSON.stringify(ranged), "audio", JSON.stringify(played));
  }
} finally {
  await browser.close();
  server.kill("SIGTERM");
}

if (process.exitCode) process.exit(process.exitCode);
