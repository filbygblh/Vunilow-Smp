// Lists every class used in the HTML pages and every class defined by the CSS,
// then reports the difference in both directions. Useful while styling.
//   node scripts/class-audit.mjs
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => (existsSync(path.join(root, p)) ? readFileSync(path.join(root, p), "utf8") : "");

const pages = ["index.html", "404.html"].map(read).join("\n");
const used = new Set();
for (const m of pages.matchAll(/class="([^"]+)"/g)) {
  for (const c of m[1].split(/\s+/)) if (c) used.add(c);
}

const css = ["css/theme.css", "css/sections.css"].map(read).join("\n");
const defined = new Set();
for (const m of css.matchAll(/\.(-?[A-Za-z_][\w-]*)/g)) defined.add(m[1]);

const unstyled = [...used].filter((c) => !defined.has(c)).sort();
const unused = [...defined].filter((c) => !used.has(c)).sort();

console.log(`used: ${used.size}   defined: ${defined.size}`);
console.log(`\nunstyled (in HTML, no CSS rule): ${unstyled.length}`);
for (const c of unstyled) console.log(`  ${c}`);
console.log(`\nunused (in CSS, not in HTML): ${unused.length}`);
for (const c of unused.slice(0, 60)) console.log(`  ${c}`);
if (unused.length > 60) console.log(`  … ${unused.length - 60} more`);
