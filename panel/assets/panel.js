(() => {
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const HEX = /^#[0-9a-f]{6}$/i;
  const NAME = /^\.?[A-Za-z0-9_]{2,16}$/;
  const ROLE_POLL = 20000;
  let me = null;
  let current = "dashboard";
  let timers = [];
  let challenge = "";

  const ERR = {
    wrong: "Wrong name or password.",
    locked: "Too many tries. Wait 15 minutes and try again.",
    "not-staff": "You are not staff, so you cannot use the panel.",
    "code-wrong": "That code is wrong. Check your Discord DMs.",
    "code-expired": "The code expired. Log in again for a new one.",
    offline: "The server is not reachable right now. Try again in a moment.",
    closed: "The panel is not set up yet.",
    forbidden: "Your role cannot do that.",
    "not-found": "Nothing was found.",
    invalid: "Check what you typed.",
    internal: "Something went wrong on the server.",
    auth: "Your session ended. Log in again."
  };

  async function post(url, data) {
    try {
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", "X-Lumina": "1" }, body: JSON.stringify(data || {}), credentials: "same-origin" });
      return await r.json();
    } catch {
      return { ok: false, error: "offline" };
    }
  }

  async function call(action, data) {
    const r = await post("/api/call", { action, ...(data || {}) });
    if (!r.ok && (r.error === "auth" || r.error === "not-staff")) {
      if (me) toast(ERR[r.error], true);
      showLogin();
    }
    return r;
  }

  function toast(text, bad) {
    const t = el("div", "toast" + (bad ? " bad" : ""), text);
    $("toasts").appendChild(t);
    setTimeout(() => t.classList.add("out"), 4200);
    setTimeout(() => t.remove(), 4800);
  }

  const can = a => !!me && me.actions.includes(a);
  const head = (uuid, size) => `https://mc-heads.net/avatar/${encodeURIComponent(uuid)}/${size}`;
  const when = ms => ms > 0 ? new Date(ms).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "-";
  const ago = ms => {
    const s = Math.max(0, (Date.now() - ms) / 1000);
    if (s < 60) return "just now";
    if (s < 3600) return `${Math.round(s / 60)} min ago`;
    if (s < 86400) return `${Math.round(s / 3600)} h ago`;
    return `${Math.round(s / 86400)} d ago`;
  };
  const time = ms => new Date(ms).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });

  function clearTimers() {
    timers.forEach(clearInterval);
    timers = [];
  }

  function showLogin() {
    clearTimers();
    me = null;
    $("view-app").hidden = true;
    $("who").hidden = true;
    $("view-login").hidden = false;
    $("login-form").hidden = false;
    $("code-form").hidden = true;
    $("login-pass").value = "";
    $("login-name").focus();
  }

  function banner(box, text, ok) {
    box.innerHTML = "";
    box.appendChild(el("div", "banner " + (ok ? "ok" : "err"), text));
  }

  $("login-form").addEventListener("submit", async e => {
    e.preventDefault();
    const name = $("login-name").value.trim();
    if (!NAME.test(name)) return banner($("login-msg"), ERR.invalid);
    banner($("login-msg"), "Checking...", true);
    const r = await post("/api/login", { name, password: $("login-pass").value });
    $("login-pass").value = "";
    if (!r.ok) return banner($("login-msg"), ERR[r.error] || ERR.offline);
    $("login-msg").innerHTML = "";
    challenge = r.challenge;
    $("login-form").hidden = true;
    $("code-form").hidden = false;
    $("login-code").value = "";
    $("login-code").focus();
  });

  $("code-back").addEventListener("click", showLogin);

  $("code-form").addEventListener("submit", async e => {
    e.preventDefault();
    const code = $("login-code").value.trim();
    const r = await post("/api/verify", { challenge, code });
    if (!r.ok) {
      banner($("code-msg"), ERR[r.error] || ERR.offline);
      if (r.error === "code-expired") setTimeout(showLogin, 1500);
      return;
    }
    $("code-msg").innerHTML = "";
    start();
  });

  $("logout").addEventListener("click", async () => {
    await post("/api/logout");
    showLogin();
  });

  const PAGES = [
    { id: "dashboard", label: "Dashboard", icon: "◆", show: () => true },
    { id: "players", label: "Online players", icon: "☺", show: () => true },
    { id: "lookup", label: "Player lookup", icon: "⌕", show: () => can("check") },
    { id: "punish", label: "Punish", icon: "⚖", show: () => ["ban", "tempban", "mute", "tempmute", "kick", "warn"].some(can) },
    { id: "punishments", label: "Punishments", icon: "☰", show: () => can("history") },
    { id: "reports", label: "Reports", icon: "⚑", show: () => can("notify") },
    { id: "chat", label: "Live chat", icon: "✉", show: () => can("notify") },
    { id: "staffchat", label: "Staff chat", icon: "✦", show: () => can("staffchat") },
    { id: "alerts", label: "Anticheat", icon: "⚠", show: () => can("sus") },
    { id: "tools", label: "Tools", icon: "⚒", show: () => TOOLS.some(t => can(t.action)) },
    { id: "console", label: "Console", icon: "›_", show: () => true },
    { id: "audit", label: "Audit log", icon: "⎙", show: () => can("audit") },
    { id: "account", label: "Account", icon: "⚙", show: () => true }
  ];

  const P = { player: { label: "Player", type: "player" }, reason: { label: "Reason", type: "text", max: 200 }, duration: { label: "Duration", type: "text", placeholder: "30m, 2h, 7d", max: 12 } };
  const TOOLS = [
    { action: "announce", title: "Announcement", desc: "Send a message to the whole server.", fields: [{ key: "message", label: "Message", type: "text", max: 200 }], cmd: v => `announce ${v.message}` },
    { action: "clearchat", title: "Clear chat", desc: "Clear the chat for every player.", fields: [], cmd: () => "clearchat", confirm: true },
    { action: "slowchat", title: "Slow chat", desc: "Set chat slow mode in seconds, or off.", fields: [{ key: "value", label: "Seconds or off", type: "text", max: 5 }], cmd: v => `slowchat ${v.value}` },
    { action: "mutechat", title: "Mute chat", desc: "Turn global chat mute on or off.", fields: [], cmd: () => "mutechat" },
    { action: "alts", title: "Alt accounts", desc: "Find accounts that share an IP.", fields: [P.player], cmd: v => `alts ${v.player}` },
    { action: "ipban", title: "IP ban", desc: "Ban a player and their IP.", fields: [P.player, P.reason], cmd: v => `ipban ${v.player} ${v.reason}`, confirm: true },
    { action: "unipban", title: "Remove IP ban", desc: "Lift an IP ban.", fields: [P.player], cmd: v => `unipban ${v.player}` },
    { action: "freeze", title: "Freeze", desc: "Freeze or unfreeze an online player.", fields: [P.player], cmd: v => `freeze ${v.player}` },
    { action: "rollback", title: "Rollback", desc: "Roll back a player's block changes (CoreProtect).", fields: [P.player, { key: "time", label: "Time", type: "text", placeholder: "1h, 3d", max: 8 }], cmd: v => `rollback ${v.player} ${v.time}`, confirm: true },
    { action: "restore", title: "Restore inventory", desc: "Restore a saved inventory.", fields: [P.player], cmd: v => `restore ${v.player}` },
    { action: "wipe", title: "Wipe player", desc: "Wipe a player's data. This cannot be undone.", fields: [P.player], cmd: v => `wipe ${v.player} confirm`, confirm: true, danger: true },
    { action: "maintenance", title: "Maintenance", desc: "Maintenance mode and its allow list.", fields: [{ key: "op", label: "Action", type: "select", options: ["status", "on", "off", "list", "add", "remove"] }, { key: "player", label: "Player (for add/remove)", type: "player", optional: true }], cmd: v => `maintenance ${v.op}${v.player ? " " + v.player : ""}` },
    { action: "chatfilter", title: "Chat filter", desc: "Test the filter or change blocked and allowed words.", fields: [{ key: "op", label: "Action", type: "select", options: ["test", "block", "unblock", "allow", "unallow"] }, { key: "text", label: "Word or text", type: "text", max: 120 }], cmd: v => `filter ${v.op} ${v.text}` },
    { action: "vpn", title: "Anti-VPN", desc: "Allow a player past the VPN check, or check them.", fields: [{ key: "op", label: "Action", type: "select", options: ["check", "allow", "unallow"] }, P.player], cmd: v => `vpn ${v.op} ${v.player}` },
    { action: "auth", title: "Login accounts", desc: "Look up or reset a player's server login.", fields: [{ key: "op", label: "Action", type: "select", options: ["info", "forcelogin", "unregister"] }, P.player], cmd: v => `auth ${v.op} ${v.player}`, confirmIf: v => v.op === "unregister" },
    { action: "crates", title: "Crate keys", desc: "Give crate keys or look up a player's keys.", fields: [{ key: "op", label: "Action", type: "select", options: ["give", "keys"] }, P.player, { key: "crate", label: "Crate (for give)", type: "select", options: ["cosmic", "blade"] }, { key: "amount", label: "Amount", type: "number", min: 1, max: 100, optional: true }], cmd: v => v.op === "give" ? `crate give ${v.player} ${v.crate} ${v.amount || 1}` : `crate keys ${v.player}` },
    { action: "media", title: "Media team", desc: "Add, remove or look up creators.", fields: [{ key: "op", label: "Action", type: "select", options: ["list", "info", "add", "remove"] }, { key: "player", label: "Player", type: "player", optional: true }, { key: "extra", label: "Channel link (add) or reason (remove)", type: "text", max: 200, optional: true }], cmd: v => `/media ${v.op}${v.player ? " " + v.player : ""}${v.extra ? " " + v.extra : ""}` },
    { action: "reload", title: "Reload configs", desc: "Reload every LuminaCore config file.", fields: [], cmd: () => "reload", confirm: true },
    { action: "setup", title: "LuckPerms setup", desc: "Apply setup.yml to LuckPerms groups.", fields: [{ key: "scope", label: "Scope", type: "select", options: ["all", "ranks", "staff"] }], cmd: v => `setup ${v.scope}`, confirm: true }
  ];

  function nav() {
    const box = $("nav");
    box.innerHTML = "";
    for (const p of PAGES) {
      if (!p.show()) continue;
      const b = el("button", "nav-item" + (p.id === current ? " on" : ""));
      b.type = "button";
      b.append(el("span", "ico", p.icon), el("span", "", p.label));
      b.addEventListener("click", () => go(p.id));
      box.appendChild(b);
    }
  }

  function go(id) {
    const page = PAGES.find(p => p.id === id && p.show()) || PAGES[0];
    current = page.id;
    clearTimers();
    timers.push(setInterval(refreshMe, ROLE_POLL));
    nav();
    const c = $("content");
    c.innerHTML = "";
    const h = el("div", "page-head");
    h.append(el("h1", "", page.label));
    c.appendChild(h);
    RENDER[page.id](c);
  }

  function window_(title, body) {
    const w = el("section", "window");
    const bar = el("div", "window-bar");
    bar.appendChild(el("h2", "", title));
    w.appendChild(bar);
    const b = el("div", "window-body");
    if (body) b.appendChild(body);
    w.appendChild(b);
    return [w, b];
  }

  function renderLines(lines) {
    const out = el("div", "console-out");
    if (!lines || !lines.length) {
      out.appendChild(el("div", "soft", "Done. The command sent no reply."));
      return out;
    }
    for (const segs of lines) {
      const line = el("div", "line");
      for (const s of segs) {
        const span = el("span", "", s.t);
        if (s.c && HEX.test(s.c)) span.style.color = s.c;
        if (s.b) span.style.fontWeight = "700";
        line.appendChild(span);
      }
      out.appendChild(line);
    }
    return out;
  }

  async function run(command, outBox, label) {
    if (outBox) {
      outBox.innerHTML = "";
      outBox.appendChild(el("div", "soft", "Running..."));
    }
    const r = await call("run", { command });
    if (!outBox) {
      if (r.ok) toast(label || "Done");
      else toast(ERR[r.error] || ERR.offline, true);
      return r;
    }
    outBox.innerHTML = "";
    if (!r.ok) {
      outBox.appendChild(el("div", "banner err", ERR[r.error] || ERR.offline));
      return r;
    }
    outBox.appendChild(renderLines(r.lines));
    return r;
  }

  function clean(v) {
    return String(v || "").replace(/[\r\n]+/g, " ").trim();
  }

  function form(fields, submitLabel, onSubmit, opts = {}) {
    const f = el("form", "form grid-form");
    const inputs = {};
    for (const fd of fields) {
      const label = el("label", "", fd.label);
      let input;
      if (fd.type === "select") {
        input = el("select");
        for (const o of fd.options) {
          const op = el("option", "", o);
          op.value = o;
          input.appendChild(op);
        }
      } else {
        input = el("input");
        input.type = fd.type === "number" ? "number" : "text";
        if (fd.min !== undefined) input.min = fd.min;
        if (fd.max !== undefined) input.type === "number" ? (input.max = fd.max) : (input.maxLength = fd.max);
        if (fd.type === "player") { input.maxLength = 16; input.spellcheck = false; input.setAttribute("list", "online-names"); }
        if (fd.placeholder) input.placeholder = fd.placeholder;
        if (!fd.optional) input.required = true;
        if (opts.values && opts.values[fd.key || "player"]) input.value = opts.values[fd.key || "player"];
      }
      inputs[fd.key || "player"] = input;
      label.appendChild(input);
      f.appendChild(label);
    }
    const btn = el("button", "btn" + (opts.danger ? " danger" : ""), submitLabel);
    btn.type = "submit";
    f.appendChild(btn);
    f.addEventListener("submit", async e => {
      e.preventDefault();
      const v = {};
      for (const [k, i] of Object.entries(inputs)) v[k] = clean(i.value);
      for (const fd of fields) {
        const k = fd.key || "player";
        if (fd.type === "player" && v[k] && !NAME.test(v[k])) return toast("That is not a valid player name.", true);
      }
      btn.disabled = true;
      try { await onSubmit(v); } finally { btn.disabled = false; }
    });
    return f;
  }

  let onlineNames = [];
  function datalist() {
    let dl = $("online-names");
    if (!dl) {
      dl = el("datalist");
      dl.id = "online-names";
      document.body.appendChild(dl);
    }
    dl.innerHTML = "";
    onlineNames.forEach(n => { const o = el("option"); o.value = n; dl.appendChild(o); });
  }

  const RENDER = {
    async dashboard(c) {
      const grid = el("div", "stat-grid");
      const stat = (label, value, sub) => { const s = el("div", "stat"); s.append(el("span", "soft", label), el("b", "num", value)); if (sub) s.append(el("small", "soft", sub)); grid.appendChild(s); return s; };
      stat("Your role", me.role.display, `${me.actions.length} permissions`);
      stat("Players online", `${me.online} / ${me.max}`);
      stat("Server TPS", String(me.tps), me.tps >= 18 ? "Healthy" : "Lagging");
      const openStat = can("notify") ? stat("Open reports", "...") : null;
      c.appendChild(grid);
      const [w, b] = window_("panel.welcome");
      b.appendChild(el("p", "", `Welcome back, ${me.name}. Everything here runs with your ${me.role.display} permissions, the same as in game, and is written to the audit log.`));
      b.appendChild(el("p", "soft", "Your role is checked again every 20 seconds. If you are promoted, new pages show up by themselves."));
      const quick = el("div", "row");
      for (const id of ["players", "punish", "reports", "console"]) {
        const p = PAGES.find(x => x.id === id);
        if (!p.show()) continue;
        const btn = el("button", "btn quiet", p.label);
        btn.type = "button";
        btn.addEventListener("click", () => go(id));
        quick.appendChild(btn);
      }
      b.appendChild(quick);
      c.appendChild(w);
      if (openStat) {
        const r = await call("reports", { filter: "open" });
        if (r.ok) openStat.querySelector("b").textContent = String(r.reports.length);
      }
    },

    async players(c) {
      const [w, b] = window_("server.online");
      c.appendChild(w);
      const table = el("div", "table");
      b.appendChild(table);
      const load = async () => {
        const r = await call("online");
        if (!r.ok) { table.innerHTML = ""; table.appendChild(el("div", "banner err", ERR[r.error] || ERR.offline)); return; }
        onlineNames = r.players.map(p => p.name);
        datalist();
        table.innerHTML = "";
        if (!r.players.length) { table.appendChild(el("p", "soft", "Nobody is online.")); return; }
        for (const p of r.players) {
          const row = el("div", "trow");
          const img = el("img", "head");
          img.src = head(p.uuid, 32); img.alt = ""; img.width = 32; img.height = 32;
          const name = el("div", "grow");
          name.append(el("b", "", p.name), el("small", "soft", ` ${p.rank}${p.staff ? " · " + p.staff : ""} · ${p.world} · ${p.ping} ms${p.vanished ? " · vanished" : ""}${p.combat ? " · in combat" : ""}`));
          row.append(img, name);
          const acts = el("div", "acts");
          const add = (label, fn, cls) => { const x = el("button", "btn small " + (cls || "quiet"), label); x.type = "button"; x.addEventListener("click", fn); acts.appendChild(x); };
          if (can("check")) add("Lookup", () => openLookup(p.name));
          if (["ban", "tempban", "mute", "tempmute", "kick", "warn"].some(can)) add("Punish", () => openPunish(p.name));
          if (can("freeze")) add("Freeze", () => confirmRun(`Freeze or unfreeze ${p.name}?`, `freeze ${p.name}`));
          row.appendChild(acts);
          table.appendChild(row);
        }
      };
      await load();
      timers.push(setInterval(load, 10000));
    },

    lookup(c) { lookupPage(c, ""); },
    punish(c) { punishPage(c, ""); },

    async punishments(c) {
      const [w, b] = window_("punish.history");
      c.appendChild(w);
      const bar = el("form", "row search");
      const q = el("input"); q.placeholder = "Search name, staff or reason"; q.maxLength = 48;
      const go_ = el("button", "btn small", "Search"); go_.type = "submit";
      bar.append(q, go_);
      b.appendChild(bar);
      const list = el("div", "table");
      const pager = el("div", "row pager");
      b.append(list, pager);
      let page = 1;
      const load = async () => {
        const r = await call("punishments", { query: q.value.trim(), page });
        list.innerHTML = ""; pager.innerHTML = "";
        if (!r.ok) { list.appendChild(el("div", "banner err", ERR[r.error] || ERR.offline)); return; }
        if (!r.rows.length) list.appendChild(el("p", "soft", "No punishments found."));
        r.rows.forEach(p => list.appendChild(punishRow(p, true, load)));
        if (page > 1) { const prev = el("button", "btn small quiet", "Newer"); prev.type = "button"; prev.onclick = () => { page--; load(); }; pager.appendChild(prev); }
        pager.appendChild(el("span", "soft", `Page ${page}`));
        if (r.more) { const next = el("button", "btn small quiet", "Older"); next.type = "button"; next.onclick = () => { page++; load(); }; pager.appendChild(next); }
      };
      bar.addEventListener("submit", e => { e.preventDefault(); page = 1; load(); });
      load();
    },

    async reports(c) {
      const [w, b] = window_("reports.queue");
      c.appendChild(w);
      const filter = el("select");
      [["open", "Open and claimed"], ["all", "All reports"]].forEach(([v, t]) => { const o = el("option", "", t); o.value = v; filter.appendChild(o); });
      const top = el("div", "row"); top.appendChild(filter); b.appendChild(top);
      const list = el("div", "table"); b.appendChild(list);
      const load = async () => {
        const r = await call("reports", { filter: filter.value });
        list.innerHTML = "";
        if (!r.ok) { list.appendChild(el("div", "banner err", ERR[r.error] || ERR.offline)); return; }
        if (!r.reports.length) { list.appendChild(el("p", "soft", "No reports. Nice and quiet.")); return; }
        for (const rep of r.reports) {
          const row = el("div", "trow report");
          const info = el("div", "grow");
          const st = el("span", "status " + rep.status.toLowerCase().replace("done:", ""), rep.status.replace("DONE:", ""));
          info.append(el("b", "", `#${rep.id} ${rep.target}`), st, el("div", "", rep.reason), el("small", "soft", `by ${rep.reporter} · ${ago(rep.created)}${rep.handler ? " · " + rep.handler : ""}`));
          row.appendChild(info);
          const acts = el("div", "acts");
          const add = (label, op, cls) => { const x = el("button", "btn small " + (cls || "quiet"), label); x.type = "button"; x.addEventListener("click", async () => { const res = await call("report", { id: rep.id, op }); toast(res.ok ? `Report #${rep.id} updated` : (ERR[res.error] || ERR.offline), !res.ok); load(); }); acts.appendChild(x); };
          if (rep.status === "OPEN") add("Claim", "claim");
          if (rep.status === "OPEN" || rep.status === "CLAIMED") { add("Resolve", "resolve", ""); add("Reject", "reject"); }
          if (can("check")) { const l = el("button", "btn small quiet", "Lookup"); l.type = "button"; l.onclick = () => openLookup(rep.target); acts.appendChild(l); }
          row.appendChild(acts);
          list.appendChild(row);
        }
      };
      filter.addEventListener("change", load);
      await load();
      timers.push(setInterval(load, 15000));
    },

    chat(c) { feedPage(c, "chat", "server.chat", false); },
    staffchat(c) { feedPage(c, "staffchat", "staff.chat", true); },

    async alerts(c) {
      const [w, b] = window_("anticheat.alerts");
      c.appendChild(w);
      const list = el("div", "cards"); b.appendChild(list);
      const load = async () => {
        const r = await call("alerts");
        list.innerHTML = "";
        if (!r.ok) { list.appendChild(el("div", "banner err", ERR[r.error] || ERR.offline)); return; }
        if (!r.suspects.length) { list.appendChild(el("p", "soft", "No suspicious players right now.")); return; }
        for (const s of r.suspects) {
          const card = el("div", "card");
          const top = el("div", "row");
          const img = el("img", "head"); img.src = head(s.uuid, 32); img.alt = ""; img.width = 32; img.height = 32;
          top.append(img, el("b", "", s.name), el("span", "chip", `${s.total} flags`), el("small", "soft", ago(s.last)));
          card.appendChild(top);
          const checks = el("div", "row tags");
          Object.entries(s.checks).forEach(([k, v]) => checks.appendChild(el("span", "tagx", `${k} ×${v}`)));
          card.appendChild(checks);
          const rec = el("ul", "recent");
          s.recent.slice(-5).reverse().forEach(f => rec.appendChild(el("li", "soft", `${time(f.time)} · ${f.check} ${f.type} ${f.info}`)));
          card.appendChild(rec);
          const acts = el("div", "row");
          if (can("check")) { const x = el("button", "btn small quiet", "Lookup"); x.type = "button"; x.onclick = () => openLookup(s.name); acts.appendChild(x); }
          if (["ban", "tempban"].some(can)) { const x = el("button", "btn small", "Punish"); x.type = "button"; x.onclick = () => openPunish(s.name); acts.appendChild(x); }
          card.appendChild(acts);
          list.appendChild(card);
        }
      };
      await load();
      timers.push(setInterval(load, 10000));
    },

    tools(c) {
      const grid = el("div", "tool-grid");
      c.appendChild(grid);
      for (const t of TOOLS) {
        if (!can(t.action)) continue;
        const [w, b] = window_(t.title.toLowerCase().replace(/[^a-z]+/g, "."));
        w.classList.add("tool");
        b.appendChild(el("p", "soft", t.desc));
        const out = el("div", "out");
        const f = form(t.fields, t.danger ? "Run (careful)" : "Run", async v => {
          const cmd = t.cmd(v);
          if ((t.confirm || (t.confirmIf && t.confirmIf(v))) && !confirm(`Run "/lumina ${cmd.replace(/^\//, "")}"?`)) return;
          await run(cmd, out);
        }, { danger: t.danger });
        b.append(f, out);
        grid.appendChild(w);
      }
    },

    console(c) {
      const [w, b] = window_("lumina.console");
      c.appendChild(w);
      b.appendChild(el("p", "soft", "Run any /lumina command (and /media) exactly like in game. Your role decides what works. Commands that need you to be in game, like invsee or tp, will say so."));
      const f = el("form", "row console-in");
      const pre = el("span", "prompt", "/lumina");
      const input = el("input");
      input.placeholder = "history Steve";
      input.maxLength = 400;
      input.spellcheck = false;
      input.setAttribute("list", "cmd-list");
      const dl = el("datalist"); dl.id = "cmd-list";
      const SUBS = { ban: "ban", tempban: "tempban", mute: "mute", tempmute: "tempmute", kick: "kick", warn: "warn", unban: "unban", unmute: "unmute", unwarn: "unwarn", history: "history", warnings: "warnings", check: "check", whois: "check", alts: "alts", ipban: "ipban", unipban: "unipban", announce: "announce", clearchat: "clearchat", slowchat: "slowchat", mutechat: "mutechat", staffchat: "staffchat", freeze: "freeze", rollback: "rollback", restore: "restore", wipe: "wipe", maintenance: "maintenance", filter: "chatfilter", vpn: "vpn", auth: "auth", crate: "crates", reload: "reload", setup: "setup", staff: "stafflist" };
      Object.entries(SUBS).forEach(([k, a]) => { if (can(a)) { const o = el("option"); o.value = k + " "; dl.appendChild(o); } });
      const btn = el("button", "btn", "Run"); btn.type = "submit";
      f.append(pre, input, btn, dl);
      b.appendChild(f);
      const log = el("div", "console-log");
      b.appendChild(log);
      const hist = [];
      let hi = 0;
      input.addEventListener("keydown", e => {
        if (e.key === "ArrowUp" && hist.length) { hi = Math.max(0, hi - 1); input.value = hist[hi]; e.preventDefault(); }
        if (e.key === "ArrowDown" && hist.length) { hi = Math.min(hist.length, hi + 1); input.value = hist[hi] || ""; e.preventDefault(); }
      });
      f.addEventListener("submit", async e => {
        e.preventDefault();
        const cmd = clean(input.value);
        if (!cmd) return;
        hist.push(cmd); hi = hist.length;
        input.value = "";
        const entry = el("div", "entry");
        entry.appendChild(el("div", "cmd", `> /${/^(lumina|lc|media)\b/i.test(cmd.replace(/^\//, "")) ? cmd.replace(/^\//, "") : "lumina " + cmd}`));
        const out = el("div");
        entry.appendChild(out);
        log.prepend(entry);
        btn.disabled = true;
        await run(cmd, out);
        btn.disabled = false;
        input.focus();
      });
      input.focus();
    },

    async audit(c) {
      const [w, b] = window_("audit.log");
      c.appendChild(w);
      const bar = el("form", "row search");
      const q = el("input"); q.placeholder = "Search staff, target or action"; q.maxLength = 48;
      const sb = el("button", "btn small", "Search"); sb.type = "submit";
      bar.append(q, sb); b.appendChild(bar);
      const list = el("div", "table audit"); const pager = el("div", "row pager");
      b.append(list, pager);
      let page = 1;
      const load = async () => {
        const r = await call("audit", { query: q.value.trim(), page });
        list.innerHTML = ""; pager.innerHTML = "";
        if (!r.ok) { list.appendChild(el("div", "banner err", ERR[r.error] || ERR.offline)); return; }
        for (const a of r.rows) {
          const row = el("div", "trow");
          const info = el("div", "grow");
          info.append(el("b", "", a.action), el("span", "", ` ${a.executor} → ${a.target}`), el("small", "soft", ` · ${a.origin.toLowerCase()} · ${when(a.created)}`));
          if (a.reason) info.appendChild(el("div", "soft small-text", a.reason));
          row.appendChild(info);
          list.appendChild(row);
        }
        if (page > 1) { const p = el("button", "btn small quiet", "Newer"); p.type = "button"; p.onclick = () => { page--; load(); }; pager.appendChild(p); }
        pager.appendChild(el("span", "soft", `Page ${page}`));
        if (r.more) { const n = el("button", "btn small quiet", "Older"); n.type = "button"; n.onclick = () => { page++; load(); }; pager.appendChild(n); }
      };
      bar.addEventListener("submit", e => { e.preventDefault(); page = 1; load(); });
      load();
    },

    async account(c) {
      const [w, b] = window_("account.sessions");
      c.appendChild(w);
      b.appendChild(el("p", "", `${me.name} · ${me.role.display}. This session ends ${when(me.expires)}.`));
      b.appendChild(el("p", "soft", "Forgot your password? Press Reset password on the staff panel post in Discord."));
      const list = el("div", "table"); b.appendChild(list);
      const r = await call("sessions");
      if (r.ok) {
        for (const s of r.sessions) {
          const row = el("div", "trow");
          const info = el("div", "grow");
          info.append(el("b", "", s.current ? "This device" : "Other device"), el("small", "soft", ` · signed in ${when(s.created)} · last active ${ago(s.lastSeen)}`), el("div", "soft small-text", s.agent || "Unknown browser"));
          row.appendChild(info);
          list.appendChild(row);
        }
      }
      const out = el("button", "btn danger", "Sign out everywhere");
      out.type = "button";
      out.addEventListener("click", async () => {
        if (!confirm("Sign out of the staff panel on every device?")) return;
        await call("logout-all");
        showLogin();
      });
      b.appendChild(out);
      const [w2, b2] = window_("account.permissions");
      const tags = el("div", "row tags");
      me.actions.forEach(a => tags.appendChild(el("span", "tagx", a)));
      b2.appendChild(tags);
      c.appendChild(w2);
    }
  };

  function punishRow(p, showName, reload) {
    const row = el("div", "trow");
    const info = el("div", "grow");
    const active = p.status === "ACTIVE";
    info.append(el("span", "ptype " + p.type.toLowerCase(), p.type), el("b", "", ` #${p.id}${showName ? " " + p.name : ""}`), el("span", "status " + p.status.toLowerCase(), p.status.toLowerCase()));
    info.appendChild(el("div", "", p.reason));
    info.appendChild(el("small", "soft", `by ${p.operator} (${p.origin.toLowerCase()}) · ${when(p.created)}${p.expires > 0 ? " · until " + when(p.expires) : ""}${p.revokedBy ? " · revoked by " + p.revokedBy : ""}`));
    row.appendChild(info);
    if (active) {
      const acts = el("div", "acts");
      let cmd = null, need = null;
      if (p.type === "BAN" || p.type === "TEMPBAN") { cmd = `unban ${p.name}`; need = "unban"; }
      if (p.type === "MUTE" || p.type === "TEMPMUTE") { cmd = `unmute ${p.name}`; need = "unmute"; }
      if (p.type === "WARN") { cmd = `unwarn ${p.id}`; need = "unwarn"; }
      if (cmd && can(need) && p.name) {
        const x = el("button", "btn small quiet", "Revoke"); x.type = "button";
        x.addEventListener("click", async () => { if (!confirm(`Run /lumina ${cmd}?`)) return; await run(cmd, null, `Revoked #${p.id}`); reload && reload(); });
        acts.appendChild(x);
      }
      row.appendChild(acts);
    }
    return row;
  }

  function lookupPage(c, name) {
    const [w, b] = window_("player.lookup");
    c.appendChild(w);
    const out = el("div");
    const f = form([{ key: "player", label: "Player", type: "player" }], "Look up", async v => {
      out.innerHTML = "";
      out.appendChild(el("p", "soft", "Loading..."));
      const r = await call("player", { name: v.player });
      out.innerHTML = "";
      if (!r.ok) { out.appendChild(el("div", "banner err", r.error === "not-found" ? "That player has never joined." : (ERR[r.error] || ERR.offline))); return; }
      const card = el("div", "profile");
      const img = el("img", "body"); img.src = `https://mc-heads.net/body/${encodeURIComponent(r.uuid)}/120`; img.alt = "";
      const info = el("div", "grow");
      info.append(el("h2", "", r.name), el("div", "soft", r.uuid));
      const facts = el("div", "facts-grid");
      const fact = (k, v, cls) => { const d = el("div", "fact"); d.append(el("span", "soft", k), el("b", cls || "", v)); facts.appendChild(d); };
      fact("Rank", r.rank);
      fact("Status", r.online ? "Online" : r.lastSeen > 0 ? `Seen ${ago(r.lastSeen)}` : "Never", r.online ? "good" : "");
      fact("Discord", r.discord || "Not linked");
      fact("Banned", r.banned ? "Yes" : "No", r.banned ? "bad" : "good");
      fact("Muted", r.muted ? "Yes" : "No", r.muted ? "bad" : "good");
      fact("Warnings", String(r.warnings));
      info.appendChild(facts);
      const acts = el("div", "row");
      if (["ban", "tempban", "mute", "tempmute", "kick", "warn"].some(can)) { const x = el("button", "btn small", "Punish"); x.type = "button"; x.onclick = () => openPunish(r.name); acts.appendChild(x); }
      if (can("alts")) { const x = el("button", "btn small quiet", "Alts"); x.type = "button"; const ao = el("div"); x.onclick = () => run(`alts ${r.name}`, ao); acts.append(x); info.append(acts, ao); } else info.appendChild(acts);
      card.append(img, info);
      out.appendChild(card);
      if (r.history) {
        out.appendChild(el("h3", "sub", `History (${r.history.length})`));
        const list = el("div", "table");
        if (!r.history.length) list.appendChild(el("p", "soft", "Clean record."));
        r.history.forEach(p => { p.name = r.name; list.appendChild(punishRow(p, false, () => f.requestSubmit())); });
        out.appendChild(list);
      }
    }, { values: { player: name } });
    b.append(f, out);
    if (name) setTimeout(() => f.requestSubmit(), 0);
  }

  function punishPage(c, name) {
    const [w, b] = window_("punish.new");
    c.appendChild(w);
    const types = [["warn", "Warn"], ["kick", "Kick"], ["tempmute", "Temp mute"], ["mute", "Mute"], ["tempban", "Temp ban"], ["ban", "Ban"]].filter(([a]) => can(a));
    const typeBox = el("div", "seg");
    let type = types[0][0];
    const out = el("div", "out");
    const f = el("form", "form grid-form");
    const pl = el("label", "", "Player"); const pin = el("input"); pin.required = true; pin.maxLength = 16; pin.setAttribute("list", "online-names"); pin.value = name || ""; pl.appendChild(pin);
    const dl = el("label", "", "Duration"); const din = el("input"); din.placeholder = "30m, 2h, 7d, 1mo"; din.maxLength = 12; dl.appendChild(din);
    const rl = el("label", "", "Reason"); const rin = el("input"); rin.required = true; rin.maxLength = 200; rin.setAttribute("list", "reason-list"); rl.appendChild(rin);
    const rlist = el("datalist"); rlist.id = "reason-list";
    ["Hacking", "Fly hacks", "X-ray", "Spam", "Advertising", "Toxicity", "Hate speech", "Griefing", "Bug abuse", "Alt account", "Inappropriate name", "Ban evasion"].forEach(x => { const o = el("option"); o.value = x; rlist.appendChild(o); });
    const btn = el("button", "btn danger", ""); btn.type = "submit";
    const refresh = () => {
      typeBox.querySelectorAll("button").forEach(x => x.classList.toggle("on", x.dataset.t === type));
      const temp = type.startsWith("temp");
      dl.hidden = !temp; din.required = temp;
      btn.textContent = `${types.find(t => t[0] === type)[1]} player`;
    };
    for (const [t, label] of types) {
      const x = el("button", "", label); x.type = "button"; x.dataset.t = t;
      x.addEventListener("click", () => { type = t; refresh(); });
      typeBox.appendChild(x);
    }
    f.append(pl, dl, rl, btn, rlist);
    f.addEventListener("submit", async e => {
      e.preventDefault();
      const p = clean(pin.value), reason = clean(rin.value), dur = clean(din.value);
      if (!NAME.test(p)) return toast("That is not a valid player name.", true);
      if (type.startsWith("temp") && !/^\d+(s|m|h|d|w|mo|y)$/i.test(dur)) return toast("Use a duration like 30m, 2h or 7d.", true);
      const cmd = type.startsWith("temp") ? `${type} ${p} ${dur} ${reason}` : `${type} ${p} ${reason}`;
      if (!confirm(`Run /lumina ${cmd}?`)) return;
      btn.disabled = true;
      await run(cmd, out);
      btn.disabled = false;
    });
    b.append(typeBox, f, out);
    refresh();
  }

  function openLookup(name) {
    current = "lookup";
    clearTimers();
    timers.push(setInterval(refreshMe, ROLE_POLL));
    nav();
    const c = $("content"); c.innerHTML = "";
    const h = el("div", "page-head"); h.appendChild(el("h1", "", "Player lookup")); c.appendChild(h);
    lookupPage(c, name);
  }

  function openPunish(name) {
    current = "punish";
    clearTimers();
    timers.push(setInterval(refreshMe, ROLE_POLL));
    nav();
    const c = $("content"); c.innerHTML = "";
    const h = el("div", "page-head"); h.appendChild(el("h1", "", "Punish")); c.appendChild(h);
    punishPage(c, name);
  }

  async function confirmRun(question, cmd) {
    if (!confirm(question)) return;
    await run(cmd, null, "Done");
  }

  function feedPage(c, action, title, canSend) {
    const [w, b] = window_(title);
    c.appendChild(w);
    const log = el("div", "feed");
    b.appendChild(log);
    let since = 0;
    let first = true;
    const load = async () => {
      const r = await call(action, { since });
      if (!r.ok) return;
      const stick = log.scrollTop + log.clientHeight >= log.scrollHeight - 30;
      for (const l of r.lines) {
        since = Math.max(since, l.seq);
        const row = el("div", "msg");
        row.appendChild(el("span", "t soft", time(l.time)));
        const n = el("button", "n", l.name + (l.origin && l.origin !== "minecraft" ? ` (${l.origin})` : ""));
        n.type = "button";
        if (can("check")) n.addEventListener("click", () => openLookup(l.name));
        row.append(n, el("span", "m", l.message));
        log.appendChild(row);
      }
      if (first && !r.lines.length) log.appendChild(el("p", "soft empty", "No messages yet. New ones show up here live."));
      if (r.lines.length) log.querySelectorAll(".empty").forEach(x => x.remove());
      while (log.children.length > 300) log.firstChild.remove();
      if (stick || first) log.scrollTop = log.scrollHeight;
      first = false;
    };
    if (canSend) {
      const f = el("form", "row send");
      const input = el("input"); input.maxLength = 256; input.placeholder = "Message the staff team";
      const btn = el("button", "btn", "Send"); btn.type = "submit";
      f.append(input, btn);
      f.addEventListener("submit", async e => {
        e.preventDefault();
        const m = clean(input.value);
        if (!m) return;
        input.value = "";
        const r = await call("staffchat-send", { message: m });
        if (!r.ok) toast(ERR[r.error] || ERR.offline, true);
        load();
      });
      b.appendChild(f);
    }
    load();
    timers.push(setInterval(load, 3000));
  }

  async function refreshMe() {
    const r = await call("me");
    if (!r.ok) return;
    const before = me;
    me = r;
    header();
    const changed = !before || before.role.key !== r.role.key || before.actions.join() !== r.actions.join();
    if (changed && before) {
      toast(before.role.weight < r.role.weight ? `You were promoted to ${r.role.display}!` : before.role.key !== r.role.key ? `Your role changed to ${r.role.display}.` : "Your permissions changed.");
      const page = PAGES.find(p => p.id === current);
      if (page && !page.show()) go("dashboard");
      else nav();
    }
  }

  function header() {
    $("who").hidden = false;
    $("me-name").textContent = me.name;
    $("me-head").src = head(me.uuid, 32);
    $("role-chip").textContent = me.role.display;
    $("server-info").textContent = `${me.online}/${me.max} online · ${me.tps} TPS`;
    $("server-dot").className = "live-dot on";
  }

  async function start() {
    const r = await call("me");
    if (!r.ok) {
      if (r.error !== "auth" && r.error !== "not-staff") {
        $("view-login").hidden = false;
        banner($("login-msg"), ERR[r.error] || ERR.offline);
      } else showLogin();
      return;
    }
    me = r;
    header();
    $("view-login").hidden = true;
    $("view-app").hidden = false;
    go("dashboard");
  }

  start();
})();
