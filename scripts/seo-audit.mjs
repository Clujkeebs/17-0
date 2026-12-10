#!/usr/bin/env node
// SEO audit: walks the sitemaps of a running site and checks each page the way a search engine reads it.
// Usage: node scripts/seo-audit.mjs [baseUrl] [--max=400] [--json=path]
// Default base is https://playunbeaten.com. Prints a summary and the worst problems; --json writes every finding.
// The weekly SEO task runs this against production, fixes what it finds, and records the counts in HANDOFF.
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const TITLE = [25, 65];
const DESC = [70, 165];

const strip = (s) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const attr = (tag, name) => tag.match(new RegExp(`${name}\\s*=\\s*"([^"]*)"`, 'i'))?.[1] ?? null;

/** Pure: everything the audit checks on one page of HTML. */
export function inspect(url, status, html) {
  const issues = [];
  const add = (code, detail = '') => issues.push({ code, detail });
  if (status !== 200) { add('status', String(status)); return { url, issues, title: null, description: null }; }
  const head = html.split(/<body[\s>]/i)[0];
  const titleM = head.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleM ? strip(titleM[1]) : null;
  const metas = head.match(/<meta\b[^>]*>/gi) ?? [];
  const meta = (n) => { const t = metas.find((m) => attr(m, 'name')?.toLowerCase() === n || attr(m, 'property')?.toLowerCase() === n); return t ? attr(t, 'content') : null; };
  const description = meta('description');
  const robots = (meta('robots') ?? '').toLowerCase();
  const canonTag = (head.match(/<link\b[^>]*>/gi) ?? []).find((l) => attr(l, 'rel')?.toLowerCase() === 'canonical');
  const canonical = canonTag ? attr(canonTag, 'href') : null;
  const body = html.slice(head.length);
  const h1s = body.match(/<h1\b/gi)?.length ?? 0;
  const imgsNoAlt = (body.match(/<img\b[^>]*>/gi) ?? []).filter((t) => attr(t, 'alt') === null).length;

  if (!title) add('title-missing');
  else if (title.length < TITLE[0]) add('title-short', `${title.length}: ${title}`);
  else if (title.length > TITLE[1]) add('title-long', `${title.length}: ${title}`);
  if (!description) add('description-missing');
  else if (description.length < DESC[0]) add('description-short', `${description.length}: ${description}`);
  else if (description.length > DESC[1]) add('description-long', `${description.length}`);
  if (robots.includes('noindex')) add('noindex-in-sitemap');
  if (!canonical) add('canonical-missing');
  else if (canonical.replace(/\/$/, '') !== url.replace(/\/$/, '')) add('canonical-elsewhere', canonical);
  if (h1s === 0) add('h1-missing');
  if (h1s > 1) add('h1-multiple', String(h1s));
  if (imgsNoAlt) add('img-no-alt', String(imgsNoAlt));
  if (!meta('og:title') && !meta('twitter:title')) add('og-missing');
  return { url, issues, title, description };
}

/** Pure: titles and descriptions shared by more than one page. */
export function duplicates(pages) {
  const out = [];
  for (const key of ['title', 'description']) {
    const seen = new Map();
    for (const p of pages) if (p[key]) seen.set(p[key], [...(seen.get(p[key]) ?? []), p.url]);
    for (const [text, urls] of seen) if (urls.length > 1) out.push({ code: `${key}-duplicate`, text, urls });
  }
  return out;
}

async function get(url) {
  try {
    const r = await fetch(url, { redirect: 'manual', headers: { 'user-agent': 'UnbeatenSEOAudit/1.0' } });
    return { status: r.status, text: r.status === 200 ? await r.text() : '' };
  } catch (e) { return { status: 0, text: String(e) }; }
}

const locs = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());

async function main() {
  const args = process.argv.slice(2);
  const base = (args.find((a) => !a.startsWith('--')) ?? 'https://playunbeaten.com').replace(/\/$/, '');
  const max = Number(args.find((a) => a.startsWith('--max='))?.slice(6) ?? 400);
  const jsonOut = args.find((a) => a.startsWith('--json='))?.slice(7);

  const index = await get(`${base}/sitemap.xml`);
  if (index.status !== 200) { console.error('sitemap index', index.status); process.exit(2); }
  const maps = locs(index.text);
  let urls = [];
  for (const m of maps) urls.push(...locs((await get(m.replace(/^https?:\/\/[^/]+/, base))).text));
  urls = [...new Set(urls)];
  const total = urls.length;
  // Static pages and games first (they are the front door), then an even spread of the rest.
  const front = urls.filter((u) => !/\/(players|teams|coaches|blog|compare|seasons)\//.test(u));
  const rest = urls.filter((u) => !front.includes(u));
  const step = Math.max(1, Math.ceil(rest.length / Math.max(1, max - front.length)));
  urls = [...front, ...rest.filter((_, i) => i % step === 0)].slice(0, max);

  const pages = [];
  for (let i = 0; i < urls.length; i += 6) {
    const batch = await Promise.all(urls.slice(i, i + 6).map(async (u) => { const r = await get(u.replace(/^https?:\/\/[^/]+/, base)); return inspect(u, r.status, r.text); }));
    pages.push(...batch);
  }
  const dups = duplicates(pages);
  const counts = {};
  for (const p of pages) for (const i of p.issues) counts[i.code] = (counts[i.code] ?? 0) + 1;
  for (const d of dups) counts[d.code] = (counts[d.code] ?? 0) + 1;

  console.log(`SEO audit of ${base}: ${pages.length} of ${total} sitemap URLs checked`);
  console.log(Object.keys(counts).length ? Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([k, v]) => `  ${k}: ${v}`).join('\n') : '  no issues');
  for (const p of pages.filter((p) => p.issues.length).slice(0, 25)) console.log(`- ${p.url}\n    ${p.issues.map((i) => i.code + (i.detail ? ` (${i.detail})` : '')).join('\n    ')}`);
  for (const d of dups.slice(0, 10)) console.log(`- ${d.code}: "${d.text}" on ${d.urls.length} pages, e.g. ${d.urls.slice(0, 3).join(', ')}`);
  if (jsonOut) writeFileSync(jsonOut, JSON.stringify({ base, checked: pages.length, total, counts, pages, duplicates: dups }, null, 2));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main();
