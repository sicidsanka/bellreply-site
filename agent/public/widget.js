/* Bellreply chat widget. Install with one line:
   <script src="https://YOUR-AGENT.workers.dev/widget.js" data-client="garage" data-name="Canal Road Garage" defer></script> */
(() => {
  const tag = document.currentScript, api = new URL("/api/chat", tag.src);
  api.searchParams.set("client", tag.dataset.client);
  const name = tag.dataset.name || "us", colour = tag.dataset.colour || "#0C3B45";
  const host = document.createElement("div");
  document.body.append(host);
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `<style>
:host{all:initial}*{box-sizing:border-box;margin:0;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
[hidden]{display:none!important}
button,input{font:inherit}:focus-visible{outline:3px solid #2C8A9C;outline-offset:2px}
.open{position:fixed;right:20px;bottom:20px;z-index:2147483000;background:var(--c);color:#fff;border:0;border-radius:6px;padding:15px 22px;font-size:16px;font-weight:600;cursor:pointer;box-shadow:0 6px 24px rgba(0,0,0,.25)}
.box{position:fixed;right:20px;bottom:20px;z-index:2147483000;width:380px;height:min(600px,calc(100dvh - 40px));background:#fff;color:#10262B;border-radius:10px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 12px 48px rgba(0,0,0,.3);font-size:16px;line-height:1.45}
.head{background:var(--c);color:#fff;padding:14px 10px 14px 18px;display:flex;align-items:center;justify-content:space-between}
.head b{display:block;font-weight:600}.head span{font-size:14px;opacity:.85}
.head button{background:none;border:0;color:#fff;font-size:15px;padding:10px;cursor:pointer}.head button:focus-visible{outline-color:#fff}
.log{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:10px}
.m{max-width:86%;padding:10px 14px;border-radius:8px;white-space:pre-wrap;overflow-wrap:anywhere}
.agent{background:#EDF2F3;align-self:flex-start}.user{background:var(--c);color:#fff;align-self:flex-end}
form{display:flex;border-top:1px solid #D3DEE0}
input{flex:1;min-width:0;border:0;padding:16px;font-size:16px;background:none;color:inherit}input:focus-visible{outline-offset:-3px}
form button{border:0;background:none;color:var(--c);font-weight:600;padding:0 18px;cursor:pointer}form button:disabled{opacity:.45}
.note{font-size:13px;color:#4A6168;padding:8px 16px;background:#F1F5F6}
@media(max-width:480px){.box{inset:0;width:auto;height:100dvh;border-radius:0}}
</style>
<button class="open" type="button">Ask a question</button>
<section class="box" role="dialog" hidden><div class="head"><div><b></b><span>AI assistant</span></div><button class="close" type="button">Close</button></div>
<div class="log" role="log" aria-live="polite" tabindex="0" aria-label="Messages"></div>
<form><input maxlength="1000" autocomplete="off" aria-label="Your question" placeholder="Type a question"><button>Send</button></form>
<p class="note">You're chatting with AI, which can make mistakes. Please don't share card or health details. Chats are saved for up to 30 days.</p></section>`;
  host.style.setProperty("--c", colour);
  const $ = s => root.querySelector(s), box = $(".box"), open = $(".open"), log = $(".log"), input = $("input"), send = $("form button");
  $(".head b").textContent = name; box.setAttribute("aria-label", "Chat with " + name);
  const chat = crypto.randomUUID(), messages = []; let sent = false, busy = false;
  const show = (role, text) => { const d = document.createElement("div"); d.className = "m " + role; d.textContent = text; log.append(d); log.scrollTop = log.scrollHeight; return d; };
  show("agent", `Hello, I'm the AI assistant for ${name}. I can answer questions about prices, services and opening hours, or pass a request to the team.`);
  open.onclick = () => { box.hidden = false; open.hidden = true; input.focus(); };
  const close = () => { box.hidden = true; open.hidden = false; open.focus(); };
  $(".close").onclick = close;
  root.addEventListener("keydown", e => { if (e.key === "Escape" && !box.hidden) close(); });
  $("form").onsubmit = async e => {
    e.preventDefault();
    const text = input.value.trim(); if (!text || busy) return;
    busy = send.disabled = true; input.value = "";
    messages.push({ role: "user", text }); show("user", text);
    const wait = show("agent", "Typing…");
    try {
      const r = await fetch(api, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat, messages: messages.slice(-24), sent }) });
      const d = await r.json();
      if (!d.reply) throw 0;
      wait.textContent = d.reply;
      if (r.ok && !d.failed) messages.push({ role: "agent", text: d.reply }); else messages.pop();
      if (d.sent) sent = true;
    } catch { messages.pop(); wait.textContent = "Sorry, that message didn't go through. Please check your connection and try again."; if (!input.value) input.value = text; }
    log.scrollTop = log.scrollHeight; busy = send.disabled = false; input.focus();
  };
})();
