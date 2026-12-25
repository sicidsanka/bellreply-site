import { TOPICS, ukDay } from "./records.js";

const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const monthName = m => new Date(m + "-15T12:00:00Z").toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
const when = t => new Date(t).toLocaleString("en-GB", { timeZone: "Europe/London", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
export const store = (env, id) => env.RECORDS.get(env.RECORDS.idFromName(id), { locationHint: "weur" });

async function same(a, b) {
  const h = async s => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
  const [x, y] = await Promise.all([h(a), h(b)]);
  return x.reduce((d, v, i) => d | (v ^ y[i]), 0) === 0;
}

// Private page for Bellreply. Sign in with any user name and REPORT_PASSWORD.
export async function reportPage(request, env, url, clients) {
  if (!env.REPORT_PASSWORD || env.REPORT_PASSWORD.length < 12) return text("Add a REPORT_PASSWORD secret of at least 12 characters in Cloudflare to use this page.", 503);
  const header = request.headers.get("Authorization") || "";
  let given = "";
  if (header.startsWith("Basic ")) { try { const d = atob(header.slice(6)); given = d.slice(d.indexOf(":") + 1); } catch {} }
  if (!given || !(await same(given, env.REPORT_PASSWORD))) {
    if (given && env.LIMITER) {
      const { success } = await env.LIMITER.limit({ key: "report:" + (request.headers.get("CF-Connecting-IP") || "unknown") });
      if (!success) return text("Too many attempts. Wait a minute, then try again.", 429);
    }
    return text("Sign in to see this page.", 401, { "WWW-Authenticate": 'Basic realm="Bellreply reports", charset="UTF-8"' });
  }

  const id = url.searchParams.get("client") || Object.keys(clients)[0];
  if (!Object.hasOwn(clients, id)) return text("Unknown client", 404);
  const db = store(env, id);

  if (request.method === "POST") {
    if (request.headers.get("Origin") !== url.origin) return text("Not allowed", 403);
    const form = await request.formData();
    await db.remove(String(form.get("chat") || ""));
    return new Response(null, { status: 303, headers: { Location: `/report?client=${encodeURIComponent(id)}` } });
  }

  const wanted = url.searchParams.get("month") || "";
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(wanted) ? wanted : ukDay().slice(0, 7);
  const [totals, months, chats] = await Promise.all([db.totals(month), db.months(), db.chats()]);
  const gaps = chats.flatMap(c => c.messages.filter(m => m.gap));
  const topics = TOPICS.map(t => [t, totals["topic:" + t] || 0]).filter(t => t[1]).sort((a, b) => b[1] - a[1]);
  const link = m => `/report?client=${encodeURIComponent(id)}&month=${m}`;

  return new Response(`<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(clients[id].name)}: ${monthName(month)}</title><style>
*{box-sizing:border-box;margin:0}body{font:17px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif;color:#10262B;max-width:860px;margin:0 auto;padding:32px 20px 80px}
h1{font-size:30px;line-height:1.2;letter-spacing:-.02em}h2{font-size:21px;margin:44px 0 12px}p{color:#4A6168}a{color:#0C3B45}
nav{display:flex;flex-wrap:wrap;gap:6px 18px;margin-bottom:28px}nav a[aria-current]{font-weight:600;text-decoration:none}
table{width:100%;border-collapse:collapse}th,td{text-align:left;font-weight:400;padding:11px 0;border-bottom:1px solid #D3DEE0}td{text-align:right;font-weight:600;font-variant-numeric:tabular-nums}
details{border-bottom:1px solid #D3DEE0}summary{cursor:pointer;padding:14px 0}.m{padding:9px 13px;border-radius:8px;margin:8px 0;max-width:86%;overflow-wrap:anywhere;white-space:pre-wrap;color:inherit}.user{background:#0C3B45;color:#fff;margin-left:auto;width:fit-content}.agent{background:#EDF2F3}
button{font:inherit;background:none;border:1px solid #9b2c2c;color:#9b2c2c;border-radius:4px;padding:8px 14px;margin:10px 0 18px;cursor:pointer}li{padding:6px 0;overflow-wrap:anywhere}
@media print{nav,.private{display:none}body{padding:0}}</style></head><body>
<nav aria-label="Clients">${Object.keys(clients).map(c => `<a href="/report?client=${encodeURIComponent(c)}"${c === id ? ' aria-current="page"' : ""}>${esc(clients[c].name)}</a>`).join("")}</nav>
<h1>${esc(clients[id].name)}: ${monthName(month)}</h1><p>What customers asked the AI agent this month.</p>
<h2>Totals</h2><table>${[["Conversations", "chats"], ["Questions asked", "questions"], ["Enquiries sent to the team", "enquiries"], ["Questions it had no answer for", "unanswered"], ["Times it was unavailable", "errors"]].map(([l, k]) => `<tr><th scope="row">${l}</th><td>${totals[k] || 0}</td></tr>`).join("")}</table>
<h2>What people asked about</h2>${topics.length ? `<table>${topics.map(([t, n]) => `<tr><th scope="row">${t[0].toUpperCase() + t.slice(1)}</th><td>${n}</td></tr>`).join("")}</table>` : "<p>No questions this month.</p>"}
<div class="private"><h2>Other months</h2><nav aria-label="Months">${months.map(m => `<a href="${link(m)}"${m === month ? ' aria-current="page"' : ""}>${monthName(m)}</a>`).join("") || "<p>None yet.</p>"}</nav>
<h2>Private review</h2><p>Everything below can contain customer details. It isn't included when you print or save this page as a PDF, and it's deleted after 30 days.</p>
<h2>Questions it couldn't answer</h2>${gaps.length ? `<ul>${gaps.map(m => `<li>${esc(m.text)}</li>`).join("")}</ul>` : "<p>None in the last 30 days.</p>"}
<h2>Conversations</h2>${chats.map(c => `<details><summary>${when(c.last)}, ${c.messages.filter(m => m.role === "user").length} ${c.messages.filter(m => m.role === "user").length === 1 ? "question" : "questions"}${c.lead ? ", enquiry sent" : ""}${c.gap ? ", needs review" : ""}</summary>${c.messages.map(m => `<p class="m ${m.role === "user" ? "user" : "agent"}">${esc(m.text)}</p>`).join("")}<form method="post"><input type="hidden" name="chat" value="${esc(c.id)}"><button>Delete this conversation</button></form></details>`).join("") || "<p>None in the last 30 days.</p>"}</div>
</body></html>`, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex", "Referrer-Policy": "same-origin", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'" } });
}
const text = (t, status, headers = {}) => new Response(t, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", ...headers } });

// On the 1st of each month: last month's numbers, with no customer details.
export async function monthlyEmail(env, clients, send, now = Date.now()) {
  const [y, m] = ukDay(now).split("-").map(Number);
  const month = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
  const parts = [];
  for (const id of Object.keys(clients)) {
    const t = await store(env, id).totals(month);
    const topics = TOPICS.map(x => [x, t["topic:" + x] || 0]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).map(x => `  ${x[0]}: ${x[1]}`).join("\n");
    parts.push(`${clients[id].name}\nConversations: ${t.chats || 0}\nQuestions: ${t.questions || 0}\nEnquiries sent: ${t.enquiries || 0}\nNo answer available: ${t.unanswered || 0}\nTimes unavailable: ${t.errors || 0}${topics ? `\nTopics:\n${topics}` : ""}`);
  }
  await send(env, env.NOTIFY_EMAIL, `Agent reports for ${monthName(month)}`, `${parts.join("\n\n")}\n\nOpen /report on your agent's web address to review conversations and save a PDF for each client.`);
}
