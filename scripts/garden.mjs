// Draws the README: assets/garden.svg (12 months of contributions as plants, and the numbers) and the signs under it.
// Runs daily in .github/workflows/stats.yml with GH_USER and GITHUB_TOKEN. If GitHub fails, the old picture stays.
import { readFileSync, writeFileSync } from "node:fs";
import { crc32, deflateSync } from "node:zlib";
import * as P from "./pixels.mjs";

const USER = process.env.GH_USER, TOKEN = process.env.GITHUB_TOKEN;
const out = (name) => new URL(`../assets/${name}`, import.meta.url);
const INK = 0x2a1d2b, CREAM = 0xfff8ea, GOLD = 0xffd35c;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const SIGNS = [["portfolio", "Portfolio"], ["x", "X"], ["linkedin", "LinkedIn"], ["dev", "DEV"], ["devpost", "Devpost"]];

// ---------- data ----------
const headers = { Accept: "application/vnd.github+json", "User-Agent": "profile-readme-stats", Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" };
async function gql(query, variables) {
  const res = await fetch("https://api.github.com/graphql", { method: "POST", headers, body: JSON.stringify({ query, variables }) });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(JSON.stringify(json.errors ?? json));
  return json.data;
}
async function read() {
  const search = await fetch(`https://api.github.com/search/issues?q=${encodeURIComponent(`type:pr author:${USER}`)}&per_page=1`, { headers });
  if (!search.ok) throw new Error(`search ${search.status}`);
  const prs = (await search.json()).total_count;
  const { contributionYears } = (await gql(`query($login: String!) { user(login: $login) { contributionsCollection { contributionYears } } }`, { login: USER })).user.contributionsCollection;
  const days = new Map();
  let commits = 0;
  for (const year of contributionYears) {
    const c = (await gql(`query($login: String!, $from: DateTime!, $to: DateTime!) { user(login: $login) { contributionsCollection(from: $from, to: $to) {
      totalCommitContributions contributionCalendar { weeks { contributionDays { date contributionCount } } } } } }`,
      { login: USER, from: `${year}-01-01T00:00:00Z`, to: `${year}-12-31T23:59:59Z` })).user.contributionsCollection;
    commits += c.totalCommitContributions;
    for (const w of c.contributionCalendar.weeks) for (const d of w.contributionDays) days.set(d.date, d.contributionCount);
  }
  const today = new Date().toISOString().slice(0, 10), past = [...days].filter(([d]) => d <= today).sort(([a], [b]) => a.localeCompare(b)).map(([, n]) => n);
  let longest = 0, run = 0, current = 0;
  for (const n of past) { run = n ? run + 1 : 0; longest = Math.max(longest, run); }
  // An empty today does not break the streak yet.
  for (let i = past.length - 1; i >= 0; i--) { if (past[i]) current++; else if (i < past.length - 1) break; }
  const now = new Date(), months = Array.from({ length: 12 }, (_, i) => {
    const key = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11 + i, 1)).toISOString().slice(0, 7);
    return { month: +key.slice(5) - 1, count: [...days].reduce((n, [d, c]) => n + (d.startsWith(key) ? c : 0), 0) };
  });
  return { prs, commits, current, longest, months };
}

// ---------- drawing ----------
function png(s) {
  const rgba = P.toRGBA(s), raw = Buffer.alloc((s.w * 4 + 1) * s.h), head = Buffer.alloc(13);
  for (let y = 0; y < s.h; y++) raw.set(rgba.subarray(y * s.w * 4, (y + 1) * s.w * 4), y * (s.w * 4 + 1) + 1);
  head.writeUInt32BE(s.w, 0); head.writeUInt32BE(s.h, 4); head.set([8, 6, 0, 0, 0], 8);
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type, "latin1"), data]), b = Buffer.alloc(body.length + 8);
    b.writeUInt32BE(data.length, 0); body.copy(b, 4); b.writeUInt32BE(crc32(body), body.length + 4);
    return b;
  };
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}
const { glyphs } = JSON.parse(readFileSync(new URL("./font.json", import.meta.url), "utf8"));
const width = (s, k) => [...s].reduce((n, c) => n + (glyphs[c]?.[0] ?? 0), 0) * k;
/** y is where capital letters start. */
function text(p, s, x, y, k, c) {
  for (const ch of s) {
    const [wide, top, ...rows] = glyphs[ch] ?? [0, 0];
    rows.forEach((bits, j) => { for (let i = 0; i < 32; i++) if (bits & (1 << i)) p.rect(x + (i - 4) * k, y + (top + j - 19) * k, k, k, c); });
    x += wide * k;
  }
}
function outlined(p, s, x, y, k, c, edge) {
  for (let j = -1; j <= 2; j++) for (let i = -1; i <= 1; i++) text(p, s, x + i * edge, y + j * edge, k, INK);
  text(p, s, x, y, k, c);
}
/** Copies a sprite, each of its pixels k wide. */
function stamp(p, s, x, y, k) { for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) { const c = s.px[j * s.w + i]; if (c) p.rect(x + i * k, y + j * k, k, k, c); } }

// January to December. The widest trees are kept for the end of the year.
const KIND = ["cherry", "pine", "sunflower", "cactus", "pine", "cherry", "sunflower", "cactus", "pine", "cherry", "maple", "oak"];
const K = 2, W = 900, H = 480, PATH_Y = 162, BED_Y = 128;
const GRASS = [0x4f9349, 0x5ba14c, 0x68ae52, 0x79bd5c], PATH = [0xb98a5a, 0xcda06c, 0xdcb57f, 0xeaca98];
function ground(w, h) {
  const p = new P.Px(w, h), depth = (x, y) => 12 - Math.abs(y - PATH_Y) + (P.blobs(x, y, 7, 11) - 0.5) * 8;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const n = P.blobs(x, y, 13, 1) * 0.7 + P.blobs(x, y, 5, 2) * 0.3, d = depth(x, y), t = P.blobs(x, y, 6, 5);
    let c = GRASS[n > 0.66 ? 3 : n > 0.5 ? 2 : n > 0.3 ? 1 : 0];
    if (P.grain(x, y, 3) > 0.965) c = P.mix(c, 0xd8ef8a, 0.35);
    if (d > 0) c = d < 1.6 ? 0x3f7a44 : d < 3.4 ? PATH[0] : t > 0.68 ? PATH[3] : t > 0.36 ? PATH[2] : PATH[1];
    p.set(x, y, c);
  }
  for (let y = 4; y < h - 4; y += 6) for (let x = 4; x < w - 4; x += 6) {
    const r = P.grain(x, y, 20); if (depth(x, y) > -5) continue;
    if (r > 0.95) { const c = [0xffffff, GOLD, 0xff9fc0, 0xb9a5ff][Math.floor(r * 1000) % 4]; p.set(x - 1, y, c).set(x + 1, y, c).set(x, y - 1, c).set(x, y + 1, c).set(x, y, 0xffe27a); }
    else if (r < 0.1) p.set(x, y, 0x3d7f43).set(x + 2, y, 0x3d7f43).set(x + 1, y + 1, 0x3d7f43);
  }
  return p;
}
function scene(s) {
  const p = new P.Px(W, H), back = ground(W / K, H / K);
  stamp(p, back, 0, 0, K);
  const step = W / K / 12;
  s.months.forEach(({ month, count }, i) => {
    const x = Math.round(step * (i + 0.5)), days = count ? Math.min(60, 2 + Math.sqrt(count) * 1.6) : 1, kind = KIND[month];
    stamp(p, P.plant(kind, 4000 + month * 97, days, 0), (x - P.PLANT.x) * K, (BED_Y - P.PLANT.y) * K, K);
    const name = MONTHS[month]; outlined(p, name, Math.round(x * K - width(name, 1) / 2), (BED_Y + 9) * K, 1, CREAM, 2);
  });
  outlined(p, "Amit Sharma", Math.round((W - width("Amit Sharma", 3)) / 2), 40, 3, CREAM, 4);
  // The numbers, on paper.
  const top = 364, cells = [[s.prs, "pull requests"], [s.commits, "commits"], [s.current, "day streak"], [s.longest, "best streak"]];
  p.rect(20, top, W - 40, 100, INK).rect(26, top + 6, W - 52, 88, CREAM);
  cells.forEach(([n, label], i) => {
    const mid = 26 + ((W - 52) / 4) * (i + 0.5), v = Number(n).toLocaleString("en-US");
    if (i) p.rect(Math.round(mid - (W - 52) / 8) - 1, top + 20, 3, 60, 0xe3d6bd);
    text(p, v, Math.round(mid - width(v, 2) / 2), top + 28, 2, INK); text(p, label, Math.round(mid - width(label, 1) / 2), top + 70, 1, 0x6a5560);
  });
  return p;
}
const uri = (s) => `data:image/png;base64,${png(s).toString("base64")}`;
function picture(s) {
  const size = { w: 16 * K, h: 20 * K }, man = [1, 0, 2].map((f) => uri(P.gardener(3, "side", f))), fly = [true, false].map((o) => uri(P.butterfly(o, GOLD)));
  const words = `${s.prs} pull requests, ${s.commits} commits, ${s.current} day streak, best streak ${s.longest} days. Contributions by month: ${s.months.map((m) => `${MONTHS[m.month]} ${m.count}`).join(", ")}`;
  const frames = man.map((u, i) => `<image class="f f${i}" href="${u}" width="${size.w}" height="${size.h}"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img"><title>${words}</title>
<style>image{image-rendering:pixelated}.walk{animation:walk 44s linear infinite}.turn{animation:turn 44s step-end infinite}.f{opacity:0;animation:f .6s step-end infinite}.f1{animation-delay:-.4s}.f2{animation-delay:-.2s}.fly{animation:fly 19s ease-in-out infinite alternate}.w0{animation:w .3s step-end infinite}.w1{animation:w .3s step-end -.15s infinite}
@keyframes walk{0%{transform:translateX(-40px)}50%{transform:translateX(${W + 8}px)}100%{transform:translateX(-40px)}}@keyframes turn{0%{transform:none}50%{transform:translateX(${size.w}px) scaleX(-1)}}@keyframes f{0%{opacity:1}33.4%{opacity:0}}@keyframes w{0%{opacity:1}50%{opacity:0}}
@keyframes fly{0%{transform:translate(90px,250px)}20%{transform:translate(250px,170px)}45%{transform:translate(420px,260px)}70%{transform:translate(640px,140px)}100%{transform:translate(800px,230px)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}.walk{transform:translateX(120px)}.f1,.w0{opacity:1}.w1{opacity:0}.fly{transform:translate(250px,170px)}}</style>
<image href="${uri(scene(s))}" width="${W}" height="${H}"/>
<g transform="translate(0 ${PATH_Y * K - size.h + 8})"><g class="walk"><g class="turn">${frames}</g></g></g>
<g class="fly"><image class="w0" href="${fly[0]}" width="10" height="8"/><image class="w1" href="${fly[1]}" width="10" height="8"/></g>
</svg>
`;
}
function signpost(label) {
  const w = 66, h = 20, p = new P.Px(w * K + 8, (h + 11) * K + 4);
  stamp(p, P.board(w, h), 2, 2, K);
  text(p, label, Math.round((p.w - width(label, 1)) / 2), 18, 1, CREAM);
  // Twice the size, so it stays sharp on phones.
  const big = new P.Px(p.w * 2, p.h * 2); stamp(big, p, 0, 0, 2);
  return big;
}

for (const [file, label] of SIGNS) writeFileSync(out(`sign-${file}.png`), png(signpost(label)));
if (!USER || !TOKEN) { console.log("garden.svg: GH_USER and GITHUB_TOKEN are not set, left unchanged"); process.exit(0); }
try { const s = await read(); writeFileSync(out("garden.svg"), picture(s)); console.log(JSON.stringify(s)); } catch (e) { console.warn(`garden.svg: GitHub failed, left unchanged. ${e.message}`); }
