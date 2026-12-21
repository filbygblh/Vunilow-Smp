#!/usr/bin/env node
/**
 * Headless browser QA: serves the site, drives Microsoft Edge over CDP and
 * checks layout, console health, interactions and accessibility basics at
 * four viewports. Screenshots land in qa/.
 *
 *   node scripts/browser-qa.mjs           (or: node scripts/browser-qa.mjs --keep)
 */
import { createServer } from "node:http";
import { readFile, mkdir, writeFile, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import os from "node:os";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const qaDir = path.join(root, "qa");
await mkdir(qaDir, { recursive: true });

const problems = [];
const fail = (m) => { problems.push(m); console.error(`  ✗ ${m}`); };
const ok = (m) => console.log(`  ✓ ${m}`);

/* ------------------------------------------------------------- edge path */
const candidates = [
  process.env.EDGE_PATH,
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "/usr/bin/microsoft-edge",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "/usr/bin/google-chrome",
].filter(Boolean);
const edge = candidates.find((p) => existsSync(p));
if (!edge) {
  console.error("No Edge/Chrome binary found. Set EDGE_PATH.");
  process.exit(1);
}

/* ---------------------------------------------------------- static server */
const mime = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json", ".webmanifest": "application/manifest+json",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2",
  ".zip": "application/zip", ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml", ".ico": "image/x-icon",
};
const server = createServer(async (req, res) => {
  try {
    let rel = decodeURIComponent(req.url.split("?")[0]);
    if (rel.endsWith("/")) rel += "index.html";
    const file = path.join(root, rel);
    if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
    const body = await readFile(file);
    res.writeHead(200, { "content-type": mime[path.extname(file).toLowerCase()] ?? "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404, { "content-type": "text/html" }).end("not found");
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const origin = `http://127.0.0.1:${server.address().port}`;

/* --------------------------------------------------------------- browser */
const debugPort = 9300 + Math.floor(Math.random() * 400);
const profile = path.join(os.tmpdir(), `vunilow-qa-${Date.now()}`);
const browser = spawn(edge, [
  "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
  "--disable-extensions", "--hide-scrollbars", "--mute-audio",
  "--force-color-profile=srgb", "--font-render-hinting=none",
  `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profile}`, "about:blank",
], { stdio: "ignore" });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function endpoint() {
  for (let i = 0; i < 120; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${debugPort}/json/list`);
      const list = await res.json();
      const page = list.find((t) => t.type === "page" && t.webSocketDebuggerUrl);
      if (page) return page.webSocketDebuggerUrl;
    } catch { /* not up yet */ }
    await sleep(150);
  }
  throw new Error("Edge did not expose a debugging target");
}

let ws, nextId = 1;
const pending = new Map();
const listeners = [];
let consoleErrors = [];

function send(method, params = {}) {
  const id = nextId++;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject, method }));
}

const evaluate = async (expression, { awaitPromise = true } = {}) => {
  const r = await send("Runtime.evaluate", {
    expression, awaitPromise, returnByValue: true, userGesture: true,
  });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + " " + (r.exceptionDetails.exception?.description ?? ""));
  return r.result?.value;
};

async function connect(url) {
  ws = new WebSocket(url);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject, method } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? reject(new Error(`${method}: ${msg.error.message}`)) : resolve(msg.result);
    } else if (msg.method) {
      for (const fn of listeners) fn(msg);
    }
  };
}

listeners.push((msg) => {
  if (msg.method === "Runtime.exceptionThrown") {
    consoleErrors.push("exception: " + (msg.params.exceptionDetails?.exception?.description ?? msg.params.exceptionDetails?.text));
  }
  if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") {
    consoleErrors.push("console.error: " + msg.params.args.map((a) => a.value ?? a.description ?? "").join(" "));
  }
  if (msg.method === "Log.entryAdded" && msg.params.entry.level === "error") {
    const { text, url } = msg.params.entry;
    consoleErrors.push(`log: ${text}${url ? ` (${url})` : ""}`);
  }
});

const shot = async (name) => {
  const { data } = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
  await writeFile(path.join(qaDir, `${name}.png`), Buffer.from(data, "base64"));
};

const VIEWPORTS = [
  { name: "desktop-1440", width: 1440, height: 900, dpr: 1, mobile: false },
  { name: "laptop-1024", width: 1024, height: 800, dpr: 1, mobile: false },
  { name: "tablet-834", width: 834, height: 1112, dpr: 1, mobile: true },
  { name: "mobile-390", width: 390, height: 844, dpr: 2, mobile: true },
  { name: "mobile-320", width: 320, height: 720, dpr: 2, mobile: true },
];

try {
  await connect(await endpoint());
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Log.enable");
  await send("DOM.enable");
  await send("Browser.grantPermissions", {
    origin,
    permissions: ["clipboardReadWrite", "clipboardSanitizedWrite"],
  }).catch(() => {});

  /* ---------------------------------------------------------- per-viewport */
  for (const vp of VIEWPORTS) {
    console.log(`\n${vp.name} (${vp.width}×${vp.height})`);
    consoleErrors = [];
    await send("Emulation.setDeviceMetricsOverride", {
      width: vp.width, height: vp.height, deviceScaleFactor: vp.dpr, mobile: vp.mobile,
    });
    await send("Page.navigate", { url: `${origin}/index.html` });
    await new Promise((r) => {
      const done = (m) => { if (m.method === "Page.loadEventFired") r(); };
      listeners.push(done);
      setTimeout(r, 8000);
    });
    await evaluate("document.fonts.ready.then(() => true)").catch(() => {});
    await sleep(350);

    const metrics = await evaluate(`(() => {
      const de = document.documentElement;
      const overflow = [];
      // Decorative art may sit past the viewport edge as long as an ancestor
      // clips it: that can never widen the document. Only unclipped strays
      // are real layout bugs.
      const clippedByAncestor = (el) => {
        for (let p = el.parentElement; p && p !== document.documentElement; p = p.parentElement) {
          const s = getComputedStyle(p);
          if (s.overflowX === 'hidden' || s.overflowX === 'clip' || s.overflow === 'hidden' || s.overflow === 'clip') return true;
        }
        return false;
      };
      for (const el of document.querySelectorAll('body *')) {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && (r.right > de.clientWidth + 1.5 || r.left < -1.5)) {
          const cs = getComputedStyle(el);
          if (cs.position !== 'fixed' && cs.position !== 'absolute' && cs.overflow !== 'hidden' && !clippedByAncestor(el)) {
            overflow.push(el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\\s+/).slice(0,2).join('.') : '') + ' [' + Math.round(r.left) + '→' + Math.round(r.right) + ']');
          }
        }
      }
      const h1 = document.querySelector('h1');
      const cs = h1 ? getComputedStyle(h1) : null;
      return {
        scrollWidth: de.scrollWidth,
        clientWidth: de.clientWidth,
        docHeight: de.scrollHeight,
        overflow: [...new Set(overflow)].slice(0, 8),
        h1Size: cs ? parseFloat(cs.fontSize) : 0,
        h1Font: cs ? cs.fontFamily.split(',')[0].replace(/["']/g, '') : '',
        bodyFont: getComputedStyle(document.body).fontFamily.split(',')[0].replace(/["']/g, ''),
        bg: getComputedStyle(document.body).backgroundColor,
        headerHeight: document.querySelector('.site-header')?.getBoundingClientRect().height ?? 0,
        sections: document.querySelectorAll('main section').length,
        navToggleVisible: (() => { const t = document.querySelector('.nav-toggle'); return t ? getComputedStyle(t).display !== 'none' : false; })(),
        navVisible: (() => { const n = document.querySelector('.nav'); if (!n) return false; const r = n.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(n).visibility !== 'hidden'; })(),
        revealHidden: [...document.querySelectorAll('.reveal')].filter((el) => parseFloat(getComputedStyle(el).opacity) < 0.5).length,
        serverCard: !!document.querySelector('.server-card'),
        addressPlate: !!document.querySelector('.address-plate'),
        h2s: document.querySelectorAll('h2').length,
      };
    })()`);

    if (metrics.scrollWidth > metrics.clientWidth + 1) fail(`${vp.name}: horizontal overflow (${metrics.scrollWidth} > ${metrics.clientWidth}) ${metrics.overflow.join(" | ")}`);
    else ok(`no horizontal overflow`);
    if (metrics.overflow.length) fail(`${vp.name}: elements outside the viewport → ${metrics.overflow.join(" | ")}`);
    if (metrics.h1Size < 30) fail(`${vp.name}: h1 renders at ${metrics.h1Size}px`);
    if (!metrics.serverCard || !metrics.addressPlate) fail(`${vp.name}: hero is missing the server card or address plate`);
    if (metrics.h2s < 6) fail(`${vp.name}: expected at least 6 h2 headings, found ${metrics.h2s}`);
    if (metrics.docHeight < 3000) fail(`${vp.name}: page is only ${metrics.docHeight}px tall — content may be missing`);
    if (vp.width >= 1024 && metrics.revealHidden > 0) fail(`${vp.name}: ${metrics.revealHidden} reveal elements never became visible`);
    if (vp.width <= 760 && !metrics.navToggleVisible) fail(`${vp.name}: nav toggle is not shown`);
    if (vp.width >= 1024 && metrics.navToggleVisible) fail(`${vp.name}: nav toggle shown on desktop`);
    if (vp.width <= 760 && metrics.navVisible) fail(`${vp.name}: nav panel open by default on mobile`);

    if (vp.name === "desktop-1440") {
      if (!/Sora/i.test(metrics.h1Font)) fail(`h1 font is ${metrics.h1Font}, expected Sora`);
      else ok(`h1 uses Sora`);
      if (!/Instrument/i.test(metrics.bodyFont)) fail(`body font is ${metrics.bodyFont}`);
      else ok(`body uses Instrument Sans`);
      if (metrics.bg !== "rgb(10, 8, 16)") fail(`body background is ${metrics.bg}`);
    }

    // full-page shot for the two anchor sizes, viewport shot otherwise
    if (vp.name === "desktop-1440" || vp.name === "mobile-390") {
      await send("Emulation.setDeviceMetricsOverride", {
        width: vp.width, height: Math.min(metrics.docHeight, 8000), deviceScaleFactor: vp.dpr, mobile: vp.mobile,
      });
      await sleep(250);
      await shot(`${vp.name}-full`);
      await send("Emulation.setDeviceMetricsOverride", {
        width: vp.width, height: vp.height, deviceScaleFactor: vp.dpr, mobile: vp.mobile,
      });
    }
    await shot(vp.name);

    if (consoleErrors.length) fail(`${vp.name}: console errors → ${consoleErrors.slice(0, 4).join(" | ")}`);
    else ok(`console clean`);
  }

  /* --------------------------------------------------------- interactions */
  console.log("\ninteractions");
  consoleErrors = [];
  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: `${origin}/index.html` });
  await sleep(1400);

  // copy IP → toast + clipboard
  await evaluate(`document.querySelector('.address-plate [data-copy]').click()`);
  await sleep(400);
  const toast = await evaluate(`(() => { const t = document.querySelector('[data-toast]'); return { text: t.textContent.trim(), visible: t.classList.contains('is-visible') }; })()`);
  if (!toast.visible) fail("copy button did not show the toast");
  else ok(`copy toast: "${toast.text}"`);
  const clip = await evaluate(`navigator.clipboard.readText().catch(() => '')`);
  if (clip && clip !== "vunilowsmp.net") fail(`clipboard has "${clip}"`);
  else if (clip) ok(`clipboard holds vunilowsmp.net`);

  // rules tabs
  const tabResult = await evaluate(`(() => {
    const chat = document.getElementById('tab-chat');
    chat.click();
    const server = document.getElementById('panel-server');
    const panel = document.getElementById('panel-chat');
    return {
      chatSelected: chat.getAttribute('aria-selected'),
      serverHidden: server.hasAttribute('hidden'),
      chatVisible: !panel.hasAttribute('hidden'),
      chatRules: panel.querySelectorAll('.rule').length,
      serverRules: server.querySelectorAll('.rule').length,
    };
  })()`);
  if (tabResult.chatSelected !== "true" || !tabResult.serverHidden || !tabResult.chatVisible) fail(`tab switch broken: ${JSON.stringify(tabResult)}`);
  else ok(`rules tabs switch (${tabResult.serverRules} server / ${tabResult.chatRules} chat)`);

  // keyboard support on tabs
  const keys = await evaluate(`(() => {
    const chat = document.getElementById('tab-chat');
    chat.focus();
    chat.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    const selected = document.querySelector('[role=tab][aria-selected=true]').id;
    return selected;
  })()`);
  if (keys !== "tab-server") fail(`ArrowLeft on tabs selected ${keys}`);
  else ok(`tabs respond to arrow keys`);

  // FAQ accordion
  const faq = await evaluate(`(() => {
    const items = [...document.querySelectorAll('.faq-item')];
    const target = items[2];
    target.open = true;
    const answer = target.querySelector('.faq-a');
    const r = answer.getBoundingClientRect();
    return { count: items.length, height: Math.round(r.height) };
  })()`);
  if (faq.height < 20) fail("FAQ answer does not expand");
  else ok(`${faq.count} FAQ items, answers expand`);

  // live status
  await sleep(600);
  const status = await evaluate(`(() => {
    const card = document.querySelector('[data-status]');
    const pill = document.querySelector('[data-status-pill]');
    return {
      card: card?.dataset.state,
      pill: pill?.dataset.state,
      text: document.querySelector('[data-status-state]')?.textContent.trim(),
      pillText: document.querySelector('[data-status-pill-text]')?.textContent.trim(),
      players: document.querySelector('[data-status-players]')?.textContent.trim(),
      version: document.querySelector('[data-status-version]')?.textContent.trim(),
    };
  })()`);
  if (["online", "offline", "error"].includes(status.card)) ok(`status resolved to "${status.card}" (${status.text}, ${status.players} players)`);
  else fail(`status never resolved: ${JSON.stringify(status)}`);
  if (status.pill !== status.card) fail(`status pill (${status.pill}) and card (${status.card}) disagree`);
  else ok(`header pill matches the card`);

  // edition switch drives the address plate and copy button
  const edition = await evaluate(`(() => {
    const bedrock = document.querySelector('[data-edition="bedrock"]');
    const java = document.querySelector('[data-edition="java"]');
    bedrock.click();
    const afterBedrock = {
      addr: document.querySelector('[data-address]').textContent.trim(),
      copy: document.querySelector('.address-plate [data-copy]').getAttribute('data-copy'),
      note: document.querySelector('[data-address-note]').textContent.trim(),
      pressed: bedrock.getAttribute('aria-pressed'),
    };
    java.click();
    const afterJava = {
      addr: document.querySelector('[data-address]').textContent.trim(),
      copy: document.querySelector('.address-plate [data-copy]').getAttribute('data-copy'),
      pressed: java.getAttribute('aria-pressed'),
    };
    return { afterBedrock, afterJava };
  })()`);
  if (edition.afterBedrock.addr !== "vunilowsmp.net:25565" || edition.afterBedrock.copy !== "vunilowsmp.net:25565" || edition.afterBedrock.pressed !== "true") {
    fail(`bedrock switch did not update the address plate: ${JSON.stringify(edition.afterBedrock)}`);
  } else ok(`edition switch sets Bedrock address (${edition.afterBedrock.addr})`);
  if (edition.afterJava.addr !== "vunilowsmp.net" || edition.afterJava.copy !== "vunilowsmp.net" || edition.afterJava.pressed !== "true") {
    fail(`java switch did not restore the address plate: ${JSON.stringify(edition.afterJava)}`);
  } else ok(`edition switch restores Java address`);

  // mobile nav
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send("Page.navigate", { url: `${origin}/index.html` });
  await sleep(1200);
  const nav = await evaluate(`(async () => {
    const toggle = document.querySelector('.nav-toggle');
    toggle.click();
    await new Promise(r => setTimeout(r, 350));
    const header = document.querySelector('.site-header');
    const panel = document.querySelector('.nav');
    const r = panel.getBoundingClientRect();
    const open = {
      expanded: toggle.getAttribute('aria-expanded'),
      headerClass: header.classList.contains('is-nav-open'),
      visible: r.height > 100 && getComputedStyle(panel).visibility !== 'hidden',
      scrim: !!document.querySelector('.nav-scrim'),
      right: Math.round(r.right), width: Math.round(r.width),
    };
    toggle.click();
    await new Promise(r => setTimeout(r, 350));
    return { open, closedExpanded: toggle.getAttribute('aria-expanded') };
  })()`);
  if (nav.open.expanded !== "true" || !nav.open.visible) fail(`mobile nav did not open: ${JSON.stringify(nav)}`);
  else ok(`mobile nav opens (${nav.open.width}px panel)`);
  if (nav.closedExpanded !== "false") fail("mobile nav did not close");
  else ok(`mobile nav closes`);
  await evaluate(`document.querySelector('.nav-toggle').click()`);
  await sleep(400);
  await shot("mobile-390-nav");

  // 404 page
  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: `${origin}/404.html` });
  await sleep(1000);
  const nf = await evaluate(`(() => ({ h1: document.querySelector('h1')?.textContent.trim(), links: document.querySelectorAll('a').length, overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 }))()`);
  if (!nf.h1) fail("404 page has no h1");
  else ok(`404 page: "${nf.h1}"`);
  if (nf.overflow) fail("404 page overflows horizontally");
  await shot("404-desktop");

  // anchor navigation + scrollspy
  await send("Page.navigate", { url: `${origin}/index.html` });
  await sleep(1200);
  const spy = await evaluate(`(async () => {
    location.hash = '#rules';
    await new Promise(r => setTimeout(r, 900));
    const active = [...document.querySelectorAll('.nav-link.is-active')].map(a => a.getAttribute('href'));
    const rules = document.getElementById('rules').getBoundingClientRect().top;
    const progress = document.querySelector('[data-scroll-progress]');
    return { active, rulesTop: Math.round(rules), progressWidth: progress ? progress.style.transform || progress.style.width : null };
  })()`);
  if (!spy.active.includes("#rules")) fail(`scrollspy did not mark Rules: ${JSON.stringify(spy)}`);
  else ok(`scrollspy marks the active section`);
  if (spy.rulesTop < 0 || spy.rulesTop > 220) fail(`#rules lands at ${spy.rulesTop}px (header overlap?)`);
  else ok(`anchor lands below the sticky header (${spy.rulesTop}px)`);

  if (consoleErrors.length) fail(`interaction console errors → ${consoleErrors.slice(0, 4).join(" | ")}`);
  else ok(`console clean through interactions`);

  /* ------------------------------------------------------------- reduced */
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await send("Page.navigate", { url: `${origin}/index.html` });
  await sleep(900);
  const reduced = await evaluate(`(() => {
    const hidden = [...document.querySelectorAll('.reveal')].filter(el => parseFloat(getComputedStyle(el).opacity) < 0.9).length;
    return { hidden };
  })()`);
  if (reduced.hidden > 0) fail(`${reduced.hidden} reveal elements stay hidden under reduced motion`);
  else ok(`reduced motion shows all content`);

  /* ------------------------------------------------------------ JS disabled */
  await send("Emulation.setScriptExecutionDisabled", { value: true });
  await send("Page.navigate", { url: `${origin}/index.html` });
  await sleep(900);
  const nojs = await evaluate(`(() => {
    const hidden = [...document.querySelectorAll('.reveal')].filter(el => parseFloat(getComputedStyle(el).opacity) < 0.9).length;
    const addr = document.querySelector('[data-address]')?.textContent.trim();
    const rules = document.querySelectorAll('#panel-server .rule').length;
    return { hidden, addr, rules };
  })()`);
  await send("Emulation.setScriptExecutionDisabled", { value: false });
  if (nojs.hidden > 0) fail(`no-JS: ${nojs.hidden} reveal elements are hidden`);
  else ok(`no-JS: all content visible`);
  if (nojs.addr !== "vunilowsmp.net" || nojs.rules !== 20) fail(`no-JS: address/rules missing (${JSON.stringify(nojs)})`);
  else ok(`no-JS: address and 20 server rules readable`);
} catch (err) {
  fail(`harness error: ${err.message}`);
} finally {
  try { ws?.close(); } catch {}
  browser.kill();
  server.close();
  await sleep(300);
  if (!process.argv.includes("--keep")) await rm(profile, { recursive: true, force: true }).catch(() => {});
}

console.log(`\nScreenshots: qa/`);
if (problems.length) {
  console.error(`\n${problems.length} problem${problems.length === 1 ? "" : "s"} found\n`);
  process.exit(1);
}
console.log(`\n  ✓ all browser checks passed\n`);
