#!/usr/bin/env node
/**
 * Structural, SEO, accessibility and budget checks for the Vunilow SMP site.
 * Runs with plain Node (no dependencies):  node scripts/verify.mjs
 * Exits 1 with a readable list of problems, 0 when the site is shippable.
 */
import { readFileSync, existsSync, statSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const problems = [];
const notes = [];
const fail = (m) => problems.push(m);
const note = (m) => notes.push(m);
const read = (p) => readFileSync(path.join(root, p), "utf8");
const size = (p) => (existsSync(path.join(root, p)) ? statSync(path.join(root, p)).size : 0);
const kb = (n) => `${(n / 1024).toFixed(1)} KB`;

/* ---------------------------------------------------------------- files */
const required = [
  "index.html",
  "404.html",
  "css/theme.css",
  "css/sections.css",
  "js/main.js",
  "README.md",
  "robots.txt",
  "sitemap.xml",
  "site.webmanifest",
  "CNAME",
  "_headers",
  ".nojekyll",
  "assets/img/favicon-32.png",
  "assets/img/apple-touch-icon.png",
  "assets/img/og-cover.jpg",
  "assets/img/logo-192.webp",
  "assets/fonts/fonts.css",
  "assets/downloads/vunilow-verity-pack.zip",
];
for (const f of required) if (!existsSync(path.join(root, f))) fail(`missing file: ${f}`);

const html = existsSync(path.join(root, "index.html")) ? read("index.html") : "";
const notFound = existsSync(path.join(root, "404.html")) ? read("404.html") : "";

/* ---------------------------------------------------------------- head */
const attr = (name, source = html) => {
  const m = new RegExp(`<meta[^>]+(?:name|property)=["']${name}["'][^>]*content=["']([^"']*)["']`, "i").exec(source)
    ?? new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:name|property)=["']${name}["']`, "i").exec(source);
  return m ? m[1] : null;
};

const title = (/<title>([\s\S]*?)<\/title>/i.exec(html) ?? [, ""])[1].trim();
if (!title) fail("index.html has no <title>");
else if (title.length < 15 || title.length > 65) fail(`title is ${title.length} chars (want 15–65): "${title}"`);

const desc = attr("description");
if (!desc) fail("missing meta description");
else if (desc.length < 50 || desc.length > 165) fail(`description is ${desc.length} chars (want 50–165)`);

if (!/<html[^>]+lang=["'][a-z-]+["']/i.test(html)) fail("html element needs a lang attribute");
if (!/<meta[^>]+name=["']viewport["'][^>]*width=device-width/i.test(html)) fail("missing responsive viewport meta");
for (const k of ["og:title", "og:description", "og:image", "og:url", "og:type"]) if (!attr(k)) fail(`missing ${k}`);
if (!attr("twitter:card")) fail("missing twitter:card");
if (!/<link[^>]+rel=["']canonical["']/i.test(html)) fail("missing canonical link");
if (!/<meta[^>]+name=["']theme-color["']/i.test(html)) fail("missing theme-color");
if (!/<link[^>]+rel=["']manifest["']/i.test(html)) fail("missing web manifest link");

/* --------------------------------------------------------------- headings */
const h1s = (html.match(/<h1\b/g) ?? []).length;
if (h1s !== 1) fail(`expected exactly one <h1>, found ${h1s}`);
if (!/<main\b/.test(html)) fail("missing <main> landmark");
if (!/<header\b/.test(html)) fail("missing <header>");
if (!/<footer\b/.test(html)) fail("missing <footer>");
if (!/class=["'][^"']*skip-link/.test(html)) fail("missing skip link");
if ((html.match(/<h2\b/g) ?? []).length < 6) fail("expected at least six <h2> section headings");

/* ------------------------------------------------------------------ ids */
const ids = [...html.matchAll(/\sid=["']([^"']+)["']/g)].map((m) => m[1]);
const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
if (dupes.length) fail(`duplicate ids: ${[...new Set(dupes)].join(", ")}`);

const anchors = [...html.matchAll(/href=["']#([A-Za-z0-9_-]+)["']/g)].map((m) => m[1]);
const broken = [...new Set(anchors)].filter((a) => !ids.includes(a));
if (broken.length) fail(`in-page links with no target: ${broken.join(", ")}`);

/* -------------------------------------------------------------- images */
const imgs = [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
imgs.forEach((tag, i) => {
  if (!/\salt=/.test(tag)) fail(`img #${i + 1} has no alt attribute: ${tag.slice(0, 70)}`);
  if (!/\swidth=/.test(tag) || !/\sheight=/.test(tag)) fail(`img #${i + 1} needs width and height: ${tag.slice(0, 70)}`);
});

/* ------------------------------------------------- local asset references */
const refs = new Set();
for (const m of html.matchAll(/(?:src|href)=["']([^"'#][^"']*)["']/g)) refs.add(m[1]);
for (const m of notFound.matchAll(/(?:src|href)=["']([^"'#][^"']*)["']/g)) refs.add(m[1]);
for (const m of html.matchAll(/url\((?:["'])?(?!https?:|data:)([^"')]+)(?:["'])?\)/g)) refs.add(m[1]);

for (const ref of refs) {
  if (/^(https?:|mailto:|data:|#|\/\/)/i.test(ref)) {
    if (/^(?:\/|\.\.\/)/.test(ref)) fail(`root-absolute path breaks file:// and Pages: ${ref}`);
    continue;
  }
  const [filePart, fragment] = ref.split("#");
  const file = filePart.split("?")[0];
  const target = path.join(root, file);
  if (!existsSync(target)) {
    fail(`referenced file does not exist: ${ref}`);
    continue;
  }
  if (fragment && /\.html?$/i.test(file)) {
    const targetIds = [...readFileSync(target, "utf8").matchAll(/\sid=["']([^"']+)["']/g)].map((m) => m[1]);
    if (!targetIds.includes(fragment)) fail(`cross-page link with no target: ${ref}`);
  }
}

/* ---------------------------------------------------------------- scripts */
const scripts = [...html.matchAll(/<script\b([^>]*)>/g)].map((m) => m[1]);
scripts.forEach((attrs, i) => {
  if (!/\bsrc=/.test(attrs)) return;
  if (!/\bdefer\b/.test(attrs) && !/\basync\b/.test(attrs)) fail(`external script #${i + 1} is render-blocking (add defer)`);
  if (/^https?:/i.test(attrs)) fail("external script source found — the site must stay dependency-free");
});
if (/<style\b/.test(html)) fail("inline <style> block found — styles belong in css/");

/* --------------------------------------------------------------- sprites */
const symbols = new Set([...html.matchAll(/<symbol[^>]+id=["']([^"']+)["']/g)].map((m) => m[1]));
for (const m of html.matchAll(/<use[^>]+href=["']#([^"']+)["']/g)) {
  if (!symbols.has(m[1])) fail(`<use> points at missing symbol #${m[1]}`);
}
if (symbols.size < 10) fail(`svg sprite has only ${symbols.size} symbols`);

/* ------------------------------------------------------------------ a11y */
if ((html.match(/<button\b/g) ?? []).length) {
  for (const [tag] of html.matchAll(/<button\b[^>]*>(?:\s*<svg[^>]*>(?:[\s\S]*?)<\/svg>)?\s*<\/button>/g)) {
    if (!/aria-label=/.test(tag)) fail(`icon-only button without aria-label: ${tag.slice(0, 80)}`);
  }
}
for (const m of html.matchAll(/<a\b[^>]*target=["']_blank["'][^>]*>/g)) {
  if (!/rel=["'][^"']*noopener/.test(m[0])) fail(`target=_blank without rel=noopener: ${m[0].slice(0, 80)}`);
}
if (!/aria-live=/.test(html)) fail("no aria-live region — status/toast updates must be announced");
if (!/role=["']tablist["']/.test(html)) fail("rules tabs need role=tablist");
if (!/role=["']tabpanel["']/.test(html)) fail("rules tabs need role=tabpanel");
if ((html.match(/<details\b/g) ?? []).length < 4) fail("FAQ should use <details> elements");

/* ------------------------------------------------------------ de-slop gate */
// The v1 page failed review as machine-made. These guards keep the tells out.
const allCss = ["css/theme.css", "css/sections.css"].filter((f) => existsSync(path.join(root, f))).map(read).join("\n");
const bannedClasses = /\b(gradient-text|eyebrow|eyebrow-dot|eyebrow-sep|ticker|ticker-track|marquee|bento|bento-card|orb|orb-layer|blob|hero-bg|hero-pixels|cta-glow)\b/;
if (bannedClasses.test(html)) fail(`de-slop: index.html still uses a banned v1 class (${(html.match(bannedClasses) ?? [""])[0]})`);
if (/\.(gradient-text|eyebrow|ticker|ticker-track|marquee|bento|bento-card|hero-bg|hero-pixels|cta-glow|orb-layer)\b/.test(allCss)) {
  fail(`de-slop: CSS still defines a banned v1 class (${(allCss.match(/\.(gradient-text|eyebrow|ticker|ticker-track|marquee|bento|bento-card|hero-bg|hero-pixels|cta-glow|orb-layer)\b/) ?? [""])[0]})`);
}
// Em dashes are a known LLM tell. A lone `—` placeholder inside an element
// (the unknown player count before the status call returns) is not prose.
const prose = html.replace(/<!--[\s\S]*?-->/g, "").replace(/>—</g, "><");
if (prose.includes("—")) fail(`de-slop: index.html prose contains an em dash (count ${(prose.match(/—/g) ?? []).length})`);
const slopPhrases = [
  /built to last/i, /questions,?\s*answered/i, /already running/i, /economy that matters/i,
  /game[- ]chang/i, /elevate your/i, /unleash/i, /seamless/i, /next[- ]level/i, /take it to the next/i,
  /not just .{0,30},? but /i, /where .{0,30} meets/i, /whether you.{0,40} or /i,
];
for (const re of slopPhrases) if (re.test(prose)) fail(`de-slop: slop phrase found in index.html: ${re}`);
// No gradient text: headings and inline spans must be flat colour.
if (/gradient-text/.test(html)) fail("de-slop: gradient-text returned");
// The reveal contract: hidden-until-scrolled is only allowed with JS on.
if (existsSync(path.join(root, "css/theme.css")) && !/html:not\(\.no-js\)\s+\.reveal/.test(read("css/theme.css"))) {
  fail("de-slop: theme.css must gate .reveal on html:not(.no-js) so no-JS readers see everything");
}
// Behaviour hooks the redesign depends on.
for (const hook of ["data-status", "data-status-pill", "data-copy", "data-edition", "data-address", "data-nav-toggle", "data-toast"]) {
  if (!html.includes(hook)) fail(`index.html is missing the ${hook} hook`);
}
if (!/class=["'][^"']*address-plate/.test(html) || !/class=["'][^"']*server-card/.test(html)) fail("index.html is missing the hero address plate or server card");
if (/<section[^>]*class=["'][^"']*hero/.test(html) && (html.match(/<h1\b/g) ?? []).length !== 1) fail("hero must hold the single h1");

/* ------------------------------------------------------- structured data */
// The JSON-LD block is the one place search engines read facts from. It must
// stay in step with what the page actually says: no invented ratings/counts,
// no Discord invite, and FAQ answers byte-identical to the visible FAQ.
const ldMatch = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html);
if (!ldMatch) fail("index.html is missing its application/ld+json block");
else {
  let graph;
  try { graph = JSON.parse(ldMatch[1])["@graph"]; } catch (e) { fail(`index.html JSON-LD does not parse: ${e.message}`); }
  if (!Array.isArray(graph)) fail("JSON-LD has no @graph array");
  else {
    for (const type of ["Organization", "WebSite", "VideoGame", "WebPage", "FAQPage"]) {
      if (!graph.some((n) => n["@type"] === type)) fail(`JSON-LD is missing the ${type} node`);
    }
    if (/discord\.(gg|com)/i.test(ldMatch[1])) fail("JSON-LD links a Discord invite");
    if (/"(aggregateRating|numberOfPlayers|offers)"\s*:/.test(ldMatch[1])) fail("JSON-LD states a rating, player count or offer that the site cannot verify");
    const faqNode = graph.find((n) => n["@type"] === "FAQPage");
    const strip = (s) => s.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
    const faqStart = html.indexOf('id="faq"');
    const faqHtml = faqStart === -1 ? "" : html.slice(faqStart, html.indexOf("</section>", faqStart));
    const visible = [...faqHtml.matchAll(/<summary class="faq-q">([\s\S]*?)<\/summary>[\s\S]*?<div class="faq-a">([\s\S]*?)<\/div>/g)].map((m) => [strip(m[1]), strip(m[2])]);
    const jsonFaq = (faqNode?.mainEntity ?? []).map((q) => [q.name, q.acceptedAnswer?.text]);
    if (visible.length !== jsonFaq.length) fail(`JSON-LD FAQ has ${jsonFaq.length} items but the page shows ${visible.length}`);
    else jsonFaq.forEach(([q, a], i) => {
      if (q !== visible[i][0] || a !== visible[i][1]) fail(`JSON-LD FAQ item ${i + 1} differs from the visible FAQ answer`);
    });
  }
}

/* --------------------------------------------------------------- css/js */
const css = ["css/theme.css", "css/sections.css"].filter((f) => existsSync(path.join(root, f)));
for (const file of css) {
  const text = read(file);
  const open = (text.match(/{/g) ?? []).length;
  const close = (text.match(/}/g) ?? []).length;
  if (open !== close) fail(`${file}: unbalanced braces (${open} { vs ${close} })`);
  if (/@import\s+url\(\s*["']?https?:/i.test(text)) fail(`${file}: remote @import found`);
  if (!/@media/.test(text)) fail(`${file}: no media queries — the layout must be responsive`);
  // theme.css carries the design system; sections.css carries all eleven page
  // sections plus their responsive rules. Gzipped both together stay ~12 KB.
  const budget = file === "css/sections.css" ? 40 * 1024 : 32 * 1024;
  if (size(file) > budget) fail(`${file} is ${kb(size(file))} (budget ${kb(budget)})`);
}

const theme = css.includes("css/theme.css") ? read("css/theme.css") : "";
const tokens = [
  "--bg", "--bg-elev", "--surface", "--surface-2", "--line", "--line-strong", "--text", "--muted",
  "--dim", "--violet", "--violet-hover", "--violet-press", "--violet-deep", "--amethyst", "--lilac",
  "--green", "--red", "--amber", "--grad-brand", "--r-xs", "--r-sm", "--r-md", "--r-full",
  "--radius", "--shadow-card", "--shadow-glow",
  "--font-display", "--font-body", "--font-mono", "--container", "--gutter", "--section-y",
  "--section-y-loud", "--header-h", "--ease-out", "--ease-in",
];
for (const t of tokens) if (!new RegExp(`${t}\\s*:`).test(theme)) fail(`theme.css does not define ${t}`);

/* ---------------------------------------------- design-system gates (v4) */
// These keep the v4 polish from drifting back into one-off styling.
const stripComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "");
const lineOf = (text, index) => text.slice(0, index).split("\n").length;
const stripBlocks = (text, opener) => {
  let out = "";
  let i = 0;
  for (;;) {
    const start = text.indexOf(opener, i);
    if (start === -1) return out + text.slice(i);
    const brace = text.indexOf("{", start + opener.length - 1);
    if (brace === -1) return out + text.slice(i);
    out += text.slice(i, start);
    let depth = 0;
    let end = brace;
    for (; end < text.length; end++) {
      if (text[end] === "{") depth += 1;
      else if (text[end] === "}") { depth -= 1; if (depth === 0) break; }
    }
    i = end + 1;
  }
};
const cssFiles = css.filter((f) => existsSync(path.join(root, f))).map((f) => [f, read(f)]);
const bareCss = new Map(cssFiles.map(([file, text]) => [file, stripComments(text)]));
const bareAll = [...bareCss.values()].join("\n");

// 1. Every radius is a token (plus the pill 50% and the 1px ping hairline).
for (const [file, text] of bareCss) {
  for (const m of text.matchAll(/border-radius\s*:\s*([^;}]+)/g)) {
    const value = m[1].trim();
    if (/var\(--r-|var\(--radius\)/.test(value)) continue;
    if (["0", "50%", "1px"].includes(value)) continue;
    fail(`radius check: ${file}:${lineOf(text, m.index)} has a one-off border-radius "${value}"`);
  }
}

// 2. Hover rules only exist inside one hover-capable media block.
for (const [file, text] of bareCss) {
  const rest = stripBlocks(text, "@media (hover: hover) and (pointer: fine)");
  const hover = /:hover\b/.exec(rest);
  if (hover) fail(`hover gate: ${file}:${lineOf(rest, hover.index)} uses :hover outside @media (hover: hover) and (pointer: fine)`);
}
if (!/@media \(hover: hover\) and \(pointer: fine\)/.test(bareAll)) fail("hover gate: no hover-capable media block in CSS");

// 3. Press feedback: at least three :active rules across the system.
const activeRules = [...bareAll.matchAll(/:active\b/g)].length;
if (activeRules < 3) fail(`press states: only ${activeRules} :active rules (want 3+)`);

// 4. Dim text must stay readable on cards (WCAG AA 4.5:1).
const rootBlock = (/:root\s*\{([\s\S]*?)\}/.exec(theme) ?? [, ""])[1];
const hexOf = (name) => {
  const m = new RegExp(`${name}\\s*:\\s*(#[0-9a-fA-F]{6})\\b`).exec(rootBlock);
  return m ? m[1] : null;
};
const lum = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
};
const contrast = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
for (const [fg, bg] of [["--dim", "--surface-2"], ["--dim", "--surface"], ["--muted", "--surface-2"]]) {
  const f = hexOf(fg);
  const b = hexOf(bg);
  if (!f || !b) { fail(`contrast: could not read ${fg} or ${bg} from :root`); continue; }
  const ratio = contrast(f, b);
  if (ratio < 4.5) fail(`contrast: ${fg} ${f} on ${bg} ${b} is ${ratio.toFixed(2)}:1 (need 4.5:1)`);
}

// 5. Motion budget: one reveal, short transitions, no "transition: all".
for (const [file, text] of bareCss) {
  if (/transition(?:-property)?\s*:\s*all\b/.test(text)) fail(`motion: ${file} uses transition: all`);
  for (const m of text.matchAll(/\b(transition|animation)\s*:\s*([^;}]+)/g)) {
    const [, prop, value] = m;
    const open = text.lastIndexOf("{", m.index);
    const sel = text.slice(Math.max(text.lastIndexOf("}", open), text.lastIndexOf(";", open), 0) + 1, open).trim();
    if (/\ball\b/.test(value) && prop === "transition") fail(`motion: ${file}:${lineOf(text, m.index)} uses "${m[0].trim()}"`);
    for (const d of value.matchAll(/(\d*\.?\d+)(ms|s)\b/g)) {
      const ms = d[2] === "s" ? parseFloat(d[1]) * 1000 : parseFloat(d[1]);
      if (prop === "transition") {
        const reveal = sel.includes(".reveal") && ms <= 420;
        if (ms > 300 && !reveal) fail(`motion: ${file}:${lineOf(text, m.index)} transition ${ms}ms is over the 300ms budget`);
      } else {
        const slowLoop = value.includes("status-pulse");
        if (ms > 500 && !slowLoop) fail(`motion: ${file}:${lineOf(text, m.index)} animation ${ms}ms is over the 500ms budget`);
      }
    }
  }
}

// 6. Colour lives in :root (or is plain white for contrast on accent fills).
for (const [file, text] of bareCss) {
  const rest = stripBlocks(text, ":root");
  for (const m of rest.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) {
    const value = m[0].toLowerCase();
    if (value === "#fff" || value === "#ffffff") continue;
    fail(`colour: ${file}:${lineOf(rest, m.index)} uses ${m[0]} outside :root`);
  }
}

const js = existsSync(path.join(root, "js/main.js")) ? read("js/main.js") : "";
if (size("js/main.js") > 16 * 1024) fail(`js/main.js is ${kb(size("js/main.js"))} (budget 16 KB)`);
for (const needed of ["mcsrvstat", "clipboard", "IntersectionObserver", "prefers-reduced-motion"]) {
  if (!js.includes(needed)) fail(`js/main.js does not mention ${needed}`);
}
if (/document\.write/.test(js)) fail("js/main.js uses document.write");

/* --------------------------------------------------------------- fonts */
const fontsCss = existsSync(path.join(root, "assets/fonts/fonts.css")) ? read("assets/fonts/fonts.css") : "";
const faceCount = (fontsCss.match(/@font-face/g) ?? []).length;
// Four variable faces (Sora, Instrument Sans upright + italic, JetBrains Mono).
if (faceCount < 4) fail(`fonts.css declares only ${faceCount} faces (want 4 variable faces)`);
if (/https?:\/\//.test(fontsCss)) fail("fonts.css references a remote URL");
for (const m of fontsCss.matchAll(/url\(['"]?\.\/([^'")]+)['"]?\)/g)) {
  if (!existsSync(path.join(root, "assets/fonts", m[1]))) fail(`fonts.css points at missing file: assets/fonts/${m[1]}`);
}
const fontBytes = existsSync(path.join(root, "assets/fonts"))
  ? readdirSync(path.join(root, "assets/fonts")).filter((f) => f.endsWith(".woff2"))
      .reduce((n, f) => n + size(`assets/fonts/${f}`), 0)
  : 0;
if (fontBytes > 200 * 1024) fail(`font payload is ${kb(fontBytes)} (budget 200 KB)`);

/* ---------------------------------------------------------------- deploy */
const cname = existsSync(path.join(root, "CNAME")) ? read("CNAME").trim() : "";
if (cname !== "www.vunilowsmp.net") fail(`CNAME should be www.vunilowsmp.net, got "${cname}"`);

const robots = existsSync(path.join(root, "robots.txt")) ? read("robots.txt") : "";
if (!/Sitemap:/i.test(robots)) fail("robots.txt has no Sitemap: line");
if (/Disallow:\s*\/\s*$/m.test(robots)) fail("robots.txt blocks the whole site");

const sitemap = existsSync(path.join(root, "sitemap.xml")) ? read("sitemap.xml") : "";
if (!/https:\/\/www\.vunilowsmp\.net\//.test(sitemap)) fail("sitemap.xml has no canonical URL");

const manifest = existsSync(path.join(root, "site.webmanifest")) ? JSON.parse(read("site.webmanifest")) : {};
if (!manifest.name || !manifest.icons?.length) fail("site.webmanifest needs name and icons");
if (manifest.icons?.some((i) => !existsSync(path.join(root, i.src)))) fail("site.webmanifest references a missing icon");

const headers = existsSync(path.join(root, "_headers")) ? read("_headers") : "";
for (const h of ["X-Content-Type-Options", "Referrer-Policy", "X-Frame-Options"]) {
  if (!headers.includes(h)) fail(`_headers is missing ${h}`);
}

/* ----------------------------------------------------------- 404 checks */
if (notFound) {
  if (!/noindex/i.test(notFound)) note("404.html could use a robots noindex meta");
  if (!/404/.test(notFound)) fail("404.html does not mention 404");
}

/* ------------------------------------------------------------- budgets */
if (size("index.html") > 70 * 1024) fail(`index.html is ${kb(size("index.html"))} (budget 70 KB)`);
if (!/loading=["']lazy["']/.test(html)) fail("no lazy-loaded images below the fold");

/* ------------------------------------------------------------- report */
console.log(`\nVunilow SMP — site verification`);
console.log(`  index.html ${kb(size("index.html"))} · theme.css ${existsSync(path.join(root, "css/theme.css")) ? kb(size("css/theme.css")) : "—"} · sections.css ${existsSync(path.join(root, "css/sections.css")) ? kb(size("css/sections.css")) : "—"} · main.js ${existsSync(path.join(root, "js/main.js")) ? kb(size("js/main.js")) : "—"} · fonts ${kb(fontBytes)}`);
for (const n of notes) console.log(`  note: ${n}`);
if (problems.length) {
  console.error(`\n${problems.length} problem${problems.length === 1 ? "" : "s"}:\n`);
  for (const p of problems) console.error(`  ✗ ${p}`);
  process.exit(1);
}
console.log(`\n  ✓ ${required.length} files present · head, landmarks, ids, links, images, a11y, budgets, deploy config all pass\n`);
