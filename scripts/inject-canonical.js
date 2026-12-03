/*
 * Inject canonical links into every HTML page, pointing at the canonical
 * host + extensionless path (https://thetestlibrary.app/...).
 * Also strips the .html suffix from existing og:url tags so canonical and
 * og:url agree — this is what resolves GSC's "duplicate, Google chose a
 * different canonical" and "page redirects" coverage issues.
 *
 * Idempotent: pages already carrying data-canonical are updated in place.
 * Run: node scripts/inject-canonical.js
 * Re-run after generate-share-pages.js (share pages are rewritten wholesale).
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const SITE = "https://thetestlibrary.app";
const MARKER = "data-canonical";

function collect(dir) {
  const out = [];
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) {
      if (!["node_modules", "assets", "scripts", "sites"].includes(name)) {
        out.push(...collect(full));
      }
    } else if (name.endsWith(".html")) {
      out.push(full);
    }
  }
  return out;
}

function canonicalFor(rel) {
  let p = "/" + rel.replace(/\\/g, "/").replace(/\.html$/, "");
  if (p === "/index") p = "/";
  return SITE + p;
}

let changed = 0;
const tagRe = new RegExp(`\\s*<link rel="canonical"[^>]*${MARKER}[^>]*>`);

for (const file of collect(ROOT)) {
  const rel = path.relative(ROOT, file);
  const canonical = canonicalFor(rel);
  let html = fs.readFileSync(file, "utf8");
  const before = html;
  const tag = `  <link rel="canonical" href="${canonical}" ${MARKER}>`;

  if (html.includes(MARKER)) {
    html = html.replace(tagRe, "\n" + tag);
  } else if (html.includes("</head>")) {
    html = html.replace("</head>", `${tag}\n</head>`);
  } else {
    console.warn(`  WARN: no </head> in ${rel}`);
    continue;
  }

  // Normalize og:url to the same extensionless canonical URL.
  html = html.replace(
    /(<meta property="og:url" content="https:\/\/thetestlibrary\.app\/[^"]+)\.html"/g,
    '$1"'
  );

  if (html !== before) {
    fs.writeFileSync(file, html, "utf8");
    changed++;
  }
}

console.log(`Canonical: ${changed} pages updated`);
