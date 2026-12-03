// Regenerates assets/activity.svg, the live GitHub card in the README: pull requests, all-time commits,
// current & longest streak, and a 12-month contribution heatmap.
// Runs daily in .github/workflows/stats.yml (GH_USER + GITHUB_TOKEN).
// Without a token, or if GitHub fails, it leaves the file as it is.
import { writeFileSync } from "node:fs";

const ACTIVITY = new URL("../assets/activity.svg", import.meta.url);
const USER = process.env.GH_USER;
const TOKEN = process.env.GITHUB_TOKEN;

const MONO = `'SF Mono', SFMono-Regular, Menlo, Consolas, 'DejaVu Sans Mono', monospace`;
const SERIF = `Georgia, 'Times New Roman', 'DejaVu Serif', serif`;
const fade = (b, dy = 24) =>
  `<animate attributeName="opacity" from="0" to="1" begin="${b}s" dur="0.9s" fill="freeze"/><animateTransform attributeName="transform" type="translate" from="0 ${dy}" to="0 0" begin="${b}s" dur="0.9s" fill="freeze" calcMode="spline" keySplines="0.2 0.8 0.2 1" keyTimes="0;1"/>`;
const fmt = (n) => Number(n).toLocaleString("en-US");

// ---------- data ----------
const HEADERS = {
  Accept: "application/vnd.github+json",
  "User-Agent": "profile-readme-stats",
  ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
};

async function gql(query, variables) {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { ...HEADERS, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(JSON.stringify(json.errors ?? json));
  return json.data;
}

async function countPrs(query) {
  const q = encodeURIComponent(query);
  const res = await fetch(`https://api.github.com/search/issues?q=${q}&per_page=1`, { headers: HEADERS });
  if (!res.ok) throw new Error(`search ${res.status}`);
  return (await res.json()).total_count;
}

const CAL = `contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } }`;

async function fetchActivity() {
  const data = await gql(
    `query($login: String!) { user(login: $login) { contributionsCollection { contributionYears ${CAL} } } }`,
    { login: USER },
  );
  const recent = data.user.contributionsCollection;
  const days = new Map();
  let commits = 0;
  for (const year of recent.contributionYears) {
    const y = await gql(
      `query($login: String!, $from: DateTime!, $to: DateTime!) { user(login: $login) {
         contributionsCollection(from: $from, to: $to) { totalCommitContributions ${CAL} } } }`,
      { login: USER, from: `${year}-01-01T00:00:00Z`, to: `${year}-12-31T23:59:59Z` },
    );
    const c = y.user.contributionsCollection;
    commits += c.totalCommitContributions;
    for (const w of c.contributionCalendar.weeks) for (const d of w.contributionDays) days.set(d.date, d.contributionCount);
  }
  const weeks = recent.contributionCalendar.weeks;
  for (const w of weeks) for (const d of w.contributionDays) days.set(d.date, d.contributionCount);

  const today = new Date().toISOString().slice(0, 10);
  const past = [...days.entries()].filter(([d]) => d <= today).sort(([a], [b]) => a.localeCompare(b));
  let longest = 0, run = 0;
  for (const [, n] of past) { run = n > 0 ? run + 1 : 0; longest = Math.max(longest, run); }
  let current = 0;
  for (let i = past.length - 1; i >= 0; i--) {
    if (past[i][1] > 0) current++;
    else if (i === past.length - 1) continue; // an empty today doesn't break the streak yet
    else break;
  }
  return { weeks, commits, current, longest, contributions: recent.contributionCalendar.totalContributions };
}

if (!USER || !TOKEN) {
  console.log("activity.svg: GH_USER / GITHUB_TOKEN not set, left unchanged");
  process.exit(0);
}
let prs, act;
try {
  [prs, act] = await Promise.all([countPrs(`type:pr author:${USER}`), fetchActivity()]);
} catch (e) {
  console.warn(`activity.svg: GitHub API failed, left unchanged. ${e.message}`);
  process.exit(0);
}
const { weeks } = act;

// ---------- numbers row ----------
const cells = [
  [fmt(prs), "", "PULL REQUESTS"],
  [fmt(act.commits), "", "COMMITS · ALL TIME"],
  [act.current, "DAYS", "CURRENT STREAK"],
  [act.longest, "DAYS", "LONGEST STREAK"],
];
const statSvg = cells
  .map(([v, unit, label], i) => {
    const x = 48 + i * 276;
    const divider = i ? `<line x1="${x - 24}" y1="106" x2="${x - 24}" y2="200" stroke="#2a2a2c"/>` : "";
    return `${divider}<g opacity="0">${fade((0.2 + i * 0.1).toFixed(2))}
  <text x="${x}" y="160" font-family="${SERIF}" font-style="italic" font-size="62" fill="#f2efe9">${v}${unit ? `<tspan font-size="22" fill="#d7ff3f" dx="5">${unit}</tspan>` : ""}</text>
  <text x="${x + 2}" y="192" font-family="${MONO}" font-size="11" letter-spacing="2" fill="#8b8b85">${label}</text></g>`;
  })
  .join("\n");

// ---------- heatmap ----------
const counts = weeks.flatMap((w) => w.contributionDays.map((d) => d.contributionCount)).filter((n) => n > 0).sort((a, b) => a - b);
const q = (p) => counts[Math.floor((counts.length - 1) * p)] ?? 1;
const [q1, q2, q3] = [q(0.25), q(0.5), q(0.75)];
const level = (n) => (n === 0 ? 0 : n <= q1 ? 1 : n <= q2 ? 2 : n <= q3 ? 3 : 4);
const FILL = ["#1c1c1e", "#d7ff3f40", "#d7ff3f80", "#d7ff3fc0", "#d7ff3f"];

const PITCH = 20.8, CELL = 16, X0 = 48, Y0 = 276;
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
let lastMonth = -1, lastLabel = -9;
const monthLabels = [];
const cols = weeks
  .map((w, wi) => {
    const x = (X0 + wi * PITCH).toFixed(1);
    const m = new Date(w.contributionDays[0].date).getUTCMonth();
    if (m !== lastMonth && wi < weeks.length - 2 && wi - lastLabel >= 3) {
      monthLabels.push(`<text x="${x}" y="${Y0 - 12}" font-family="${MONO}" font-size="10" letter-spacing="1.5" fill="#8b8b85">${MONTHS[m]}</text>`);
      lastMonth = m;
      lastLabel = wi;
    }
    const rects = w.contributionDays
      .map((d) => {
        const dow = new Date(d.date).getUTCDay();
        return `<rect x="${x}" y="${(Y0 + dow * PITCH).toFixed(1)}" width="${CELL}" height="${CELL}" rx="4" fill="${FILL[level(d.contributionCount)]}"><title>${d.date}: ${d.contributionCount}</title></rect>`;
      })
      .join("");
    return `<g opacity="0"><animate attributeName="opacity" from="0" to="1" begin="${(0.3 + wi * 0.018).toFixed(3)}s" dur="0.5s" fill="freeze"/>${rects}</g>`;
  })
  .join("\n");

const LY = Y0 + 7 * PITCH + 26;
const legendX = 1152 - 44 - 5 * PITCH;
const legend = FILL.map((f, i) => `<rect x="${(legendX + i * PITCH).toFixed(1)}" y="${LY - 12}" width="${CELL}" height="${CELL}" rx="4" fill="${f}"/>`).join("");
const H = LY + 40;

writeFileSync(
  ACTIVITY,
  `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="${H}" viewBox="0 0 1200 ${H}" role="img">
<title>GitHub: ${cells.map(([v, u, l]) => `${v}${u ? " " + u.toLowerCase() : ""} ${l.toLowerCase()}`).join(", ")}</title>
<rect width="1200" height="${H}" rx="20" fill="#0b0b0c"/>
<text x="48" y="52" font-family="${MONO}" font-size="13" letter-spacing="2.4" fill="#d7ff3f">GITHUB ACTIVITY</text>
<circle cx="1022" cy="47" r="4" fill="#d7ff3f"><animate attributeName="opacity" values="1;0.15;1" dur="1.6s" repeatCount="indefinite"/></circle>
<text x="1152" y="51" text-anchor="end" font-family="${MONO}" font-size="11" letter-spacing="2" fill="#8b8b85">LIVE · DAILY</text>
<line x1="48" y1="76" x2="1152" y2="76" stroke="#2a2a2c" stroke-width="1" stroke-dasharray="1104" stroke-dashoffset="1104"><animate attributeName="stroke-dashoffset" from="1104" to="0" begin="0.1s" dur="1.2s" fill="freeze"/></line>
${statSvg}
<line x1="48" y1="228" x2="1152" y2="228" stroke="#2a2a2c"/>
${monthLabels.join("")}
${cols}
<text x="48" y="${LY}" font-family="${MONO}" font-size="10" letter-spacing="1.5" fill="#8b8b85">@${USER.toUpperCase()} · PAST 12 MONTHS</text>
<text x="${legendX - 12}" y="${LY}" text-anchor="end" font-family="${MONO}" font-size="10" letter-spacing="1.5" fill="#8b8b85">LESS</text>${legend}<text x="1152" y="${LY}" text-anchor="end" font-family="${MONO}" font-size="10" letter-spacing="1.5" fill="#8b8b85">MORE</text>
</svg>
`,
);
console.log(`activity.svg: ${cells.map(([v, , l]) => `${l}=${v}`).join(", ")}`);
