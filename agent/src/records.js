import { DurableObject } from "cloudflare:workers";

// One private store per client.
// Chats hold customer details, so they are deleted automatically.
// Daily totals hold only numbers and topics, so they are kept for reports.
const KEEP_CHATS_DAYS = 29;      // with a daily clean-up, nothing is kept past 30 days
const KEEP_TOTALS_DAYS = 400;
const DAY = 86400000;

export const TOPICS = ["prices", "opening hours", "location", "bookings", "services", "complaints", "urgent problems", "other"];
export const ukDay = (t = Date.now()) => new Date(t).toLocaleDateString("en-CA", { timeZone: "Europe/London" });

export class Records extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS chats (id TEXT PRIMARY KEY, started INTEGER, last INTEGER, lead INTEGER DEFAULT 0, gap INTEGER DEFAULT 0);
      CREATE TABLE IF NOT EXISTS messages (n INTEGER PRIMARY KEY AUTOINCREMENT, chat TEXT, at INTEGER, role TEXT, text TEXT, gap INTEGER DEFAULT 0);
      CREATE INDEX IF NOT EXISTS by_chat ON messages (chat);
      CREATE TABLE IF NOT EXISTS totals (day TEXT, name TEXT, n INTEGER, PRIMARY KEY (day, name));`);
  }

  async save({ chat, question, reply, topic, gap, lead, failed }) {
    const now = Date.now(), day = ukDay(now);
    const isNew = !this.sql.exec("SELECT 1 FROM chats WHERE id = ?", chat).toArray().length;
    if (isNew) this.sql.exec("INSERT INTO chats (id, started, last) VALUES (?, ?, ?)", chat, now, now);
    this.sql.exec("UPDATE chats SET last = ?, lead = max(lead, ?), gap = max(gap, ?) WHERE id = ?", now, lead ? 1 : 0, gap ? 1 : 0, chat);
    this.sql.exec("INSERT INTO messages (chat, at, role, text, gap) VALUES (?, ?, 'user', ?, ?), (?, ?, 'agent', ?, 0)", chat, now, question, gap ? 1 : 0, chat, now, reply);
    const add = name => this.sql.exec("INSERT INTO totals VALUES (?, ?, 1) ON CONFLICT (day, name) DO UPDATE SET n = n + 1", day, name);
    if (isNew) add("chats");
    add("questions");
    if (lead) add("enquiries");
    if (gap) add("unanswered");
    if (failed) add("errors"); else add("topic:" + (TOPICS.includes(topic) ? topic : "other"));
    if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(now + DAY);
  }

  async alarm() {
    this.clean();
    await this.ctx.storage.setAlarm(Date.now() + DAY);
  }

  // The clock can be passed in for testing.
  clean(now = Date.now()) {
    const limit = now - KEEP_CHATS_DAYS * DAY;
    // Each message goes 29 days after it was written, even if the chat carried on.
    this.sql.exec("DELETE FROM messages WHERE at < ?", limit);
    this.sql.exec("DELETE FROM chats WHERE last < ?", limit);
    this.sql.exec("DELETE FROM totals WHERE day < ?", ukDay(now - KEEP_TOTALS_DAYS * DAY));
  }

  totals(month) {
    const out = {};
    for (const r of this.sql.exec("SELECT name, sum(n) AS n FROM totals WHERE day LIKE ? GROUP BY name", month + "-%")) out[r.name] = r.n;
    return out;
  }

  months() {
    return this.sql.exec("SELECT DISTINCT substr(day, 1, 7) AS m FROM totals ORDER BY m DESC").toArray().map(r => r.m);
  }

  chats() {
    this.clean();
    return this.sql.exec("SELECT * FROM chats ORDER BY last DESC LIMIT 200").toArray().map(c => ({
      ...c, messages: this.sql.exec("SELECT at, role, text, gap FROM messages WHERE chat = ? ORDER BY n", c.id).toArray()
    }));
  }

  remove(chat) {
    this.sql.exec("DELETE FROM messages WHERE chat = ?", chat);
    this.sql.exec("DELETE FROM chats WHERE id = ?", chat);
  }
}
