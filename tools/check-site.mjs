// Static checks for the site in public/. No dependencies, Node 20+.
//   node tools/check-site.mjs          check
//   node tools/check-site.mjs --fix    also rewrite the stylesheet version in all pages
// Fails on: broken internal links, anything the CSP would block
// (inline styles, inline scripts, event handlers), external resources,
// a stylesheet link whose ?v= does not match the current site.css.
// Warns on: PLATZHALTER markers that must be filled before go-live.
//
// Why the ?v=: Cloudflare's zone "Browser Cache TTL" lets browsers keep
// site.css for hours. A new page with an old stylesheet renders broken,
// so every CSS change must produce a new URL.

import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, relative, sep } from "node:path";

const root = new URL("../public/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const SITE = "https://krystianschmidt.de/"; // own origin, e.g. rel=canonical
const FIX = process.argv.includes("--fix");
const errors = [];
const warnings = [];

const cssVersion = createHash("sha256")
  .update(readFileSync(join(root, "assets", "site.css")))
  .digest("hex")
  .slice(0, 10);
const cssHref = `/assets/site.css?v=${cssVersion}`;

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const files = walk(root);
const htmlFiles = files.filter((f) => f.endsWith(".html"));

function resolves(urlPath) {
  const clean = decodeURI(urlPath.split("#")[0].split("?")[0]);
  if (clean === "" || clean === "/") return existsSync(join(root, "index.html"));
  const rel = clean.replace(/^\//, "");
  const candidates = [rel, `${rel}.html`, join(rel, "index.html")];
  return candidates.some((c) => existsSync(join(root, c)) && statSync(join(root, c)).isFile());
}

for (const file of htmlFiles) {
  const name = relative(root, file).split(sep).join("/");
  let html = readFileSync(file, "utf8");

  const cssLinks = [...html.matchAll(/href="(\/assets\/site\.css[^"]*)"/g)].map((m) => m[1]);
  if (FIX && cssLinks.some((h) => h !== cssHref)) {
    html = html.replace(/href="\/assets\/site\.css[^"]*"/g, `href="${cssHref}"`);
    writeFileSync(file, html);
    console.log(`fixed: ${name} -> ${cssHref}`);
  } else {
    for (const h of cssLinks) {
      if (h !== cssHref) errors.push(`${name} stylesheet ${h} is stale, expected ${cssHref} (run with --fix)`);
    }
  }
  const lines = html.split("\n");

  lines.forEach((line, i) => {
    const at = `${name}:${i + 1}`;
    if (/\sstyle\s*=/.test(line)) errors.push(`${at} inline style attribute (blocked by CSP)`);
    if (/<style[\s>]/i.test(line)) errors.push(`${at} <style> element (blocked by CSP)`);
    if (/<script(?![^>]*\ssrc=)[^>]*>/i.test(line)) errors.push(`${at} inline <script> (blocked by CSP)`);
    if (/\son[a-z]+\s*=/i.test(line)) errors.push(`${at} inline event handler (blocked by CSP)`);
    if (/PLATZHALTER/.test(line)) warnings.push(`${at} PLATZHALTER still in page`);
  });

  for (const m of html.matchAll(/\s(href|src)="([^"]+)"/g)) {
    const [, attr, url] = m;
    const isLink = attr === "href" && !/<link\b[^>]*$/.test(html.slice(0, m.index));
    if (url.startsWith("/") && !url.startsWith("//")) {
      if (!resolves(url)) errors.push(`${name} broken internal ${attr}: ${url}`);
    } else if (url.startsWith("#")) {
      const id = url.slice(1);
      if (id && !html.includes(`id="${id}"`)) errors.push(`${name} missing anchor: ${url}`);
    } else if (/^(https?:)?\/\//.test(url) && !isLink && !url.startsWith(SITE)) {
      errors.push(`${name} external resource (CSP allows only 'self'): ${url}`);
    }
  }
}

for (const w of warnings) console.log(process.env.GITHUB_ACTIONS ? `::warning::${w}` : `warning: ${w}`);
for (const e of errors) console.log(process.env.GITHUB_ACTIONS ? `::error::${e}` : `error: ${e}`);
console.log(`${htmlFiles.length} pages, ${files.length} files, ${errors.length} errors, ${warnings.length} warnings`);
process.exit(errors.length ? 1 : 0);
