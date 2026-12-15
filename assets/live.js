(() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const NAME = /^\.?[A-Za-z0-9_]{2,16}$/;
  const head = (id, size) => `https://mc-heads.net/avatar/${encodeURIComponent(id)}/${size}`;
  const BADGES = ["vip", "vipplus", "mvp", "mvpplus"];
  const date = ms => ms > 0 ? new Date(ms).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "-";
  const ago = ms => {
    const s = Math.max(0, (Date.now() - ms) / 1000);
    if (s < 90) return "just now";
    if (s < 5400) return `${Math.round(s / 60)} min ago`;
    if (s < 129600) return `${Math.round(s / 3600)} h ago`;
    return `${Math.round(s / 86400)} days ago`;
  };
  const hours = min => min < 60 ? `${min} min` : `${Math.floor(min / 60).toLocaleString()} h`;
  const get = async url => {
    const res = await fetch(url, { cache: "no-store" });
    return { status: res.status, data: await res.json().catch(() => ({ ok: false })) };
  };

  async function status() {
    const box = $("live-status");
    if (!box) return;
    let r;
    try { r = (await get("/api/status")).data; } catch { r = { ok: false }; }
    const online = $("live-online"), tps = $("live-tps"), list = $("live-players");
    if (!r.ok) {
      box.innerHTML = '<span class="dot off">Offline</span>';
      if (online) online.textContent = "-";
      if (tps) tps.textContent = "-";
      if (list) list.innerHTML = "";
      return;
    }
    box.innerHTML = r.maintenance ? '<span class="dot warn">Maintenance</span>' : '<span class="dot on">Online</span>';
    if (online) online.textContent = `${r.online} / ${r.max}`;
    if (tps) tps.textContent = r.tps.toFixed(1);
    if (list) {
      const shown = (r.players || []).slice(0, 24);
      list.innerHTML = shown.map(n => `<a href="/player/${encodeURIComponent(n)}"><img src="${head(n, 20)}" alt="" loading="lazy">${esc(n)}</a>`).join("")
        + ((r.players || []).length > shown.length ? `<span class="soft">+${r.players.length - shown.length} more</span>` : "");
    }
  }

  function lookupForm(form, input, go) {
    if (!form) return;
    form.addEventListener("submit", e => {
      e.preventDefault();
      const n = input.value.trim();
      if (!n || NAME.test(n)) go(n);
      else input.setAttribute("aria-invalid", "true");
    });
    input.addEventListener("input", () => input.removeAttribute("aria-invalid"));
  }

  async function profile() {
    const box = $("profile");
    if (!box) return;
    const input = $("who");
    lookupForm($("lookup"), input, n => { if (n) location.href = `/player/${encodeURIComponent(n)}`; });
    const name = decodeURIComponent(location.pathname.replace(/^\/player\/?/, "").replace(/\.html$/, "").replace(/^player$/, "")).trim();
    if (!name) {
      box.innerHTML = '<p class="soft">Type a username above to see their profile.</p>';
      input.focus();
      return;
    }
    input.value = name;
    document.title = `${name} - LuminaSMP`;
    if (!NAME.test(name)) {
      box.innerHTML = '<div class="banner err">That is not a valid Minecraft username.</div>';
      return;
    }
    box.innerHTML = '<p class="soft">Loading profile...</p>';
    let r;
    try { r = await get(`/api/profile?name=${encodeURIComponent(name)}`); } catch { r = { status: 503, data: {} }; }
    if (r.status === 404) {
      box.innerHTML = `<div class="banner err"><b>${esc(name)}</b> has never played on LuminaSMP.</div>`;
      return;
    }
    if (!r.data.ok) {
      box.innerHTML = '<div class="banner err">The server is not reachable right now, so profiles cannot be loaded. Try again in a moment.</div>';
      return;
    }
    const p = r.data;
    document.title = `${p.name} - LuminaSMP`;
    const kd = p.deaths > 0 ? (p.kills / p.deaths).toFixed(2) : p.kills.toFixed(2);
    const badge = BADGES.includes(p.rank) ? `<img src="/badges/${p.rank}.png" alt="[${esc(p.rankName)}]">` : `<span class="chip">${esc(p.rankName)}</span>`;
    const stats = [
      ["Playtime", hours(p.playtime)], ["Player kills", p.kills.toLocaleString()], ["Deaths", p.deaths.toLocaleString()],
      ["K/D", kd], ["Mob kills", p.mobKills.toLocaleString()], ["Travelled", `${p.distance.toLocaleString()} km`]
    ];
    box.innerHTML = `
      <section class="window profile" aria-labelledby="p-name">
        <div class="window-bar" style="grid-column:1/-1"><h2>player.${esc(p.name.toLowerCase())}</h2></div>
        <div class="stage" id="p-stage" tabindex="0" role="group" aria-label="3D model of ${esc(p.name)}. Drag, or use the left and right arrow keys, to turn it."><span class="stage-note">Drag to turn.</span></div>
        <div class="window-body">
          <div class="profile-head"><h2 id="p-name">${esc(p.name)}</h2>${badge}</div>
          <p>${p.online ? '<span class="dot on">Online now</span>' : `<span class="dot">Last seen ${esc(ago(p.lastSeen))}</span>`}</p>
          ${p.banned ? `<div class="banner err">This player is banned. <a href="/bans?name=${encodeURIComponent(p.name)}">See the ban</a></div>` : ""}
          <div class="stats">${stats.map(([k, v]) => `<div class="stat"><span>${k}</span><b class="num">${esc(v)}</b></div>`).join("")}</div>
          <dl class="facts">
            <div><dt>Rank</dt><dd>${esc(p.rankName)}</dd></div>
            <div><dt>First joined</dt><dd>${esc(date(p.firstJoin))}</dd></div>
            <div><dt>Last seen</dt><dd>${p.online ? "Online now" : esc(date(p.lastSeen))}</dd></div>
          </dl>
        </div>
      </section>`;
    if (window.Player3D) Player3D.mount($("p-stage"), { name: p.name, yaw: -28 });
  }

  async function bans() {
    const body = $("bans");
    if (!body) return;
    const params = new URLSearchParams(location.search);
    const input = $("ban-name");
    const clear = $("ban-clear");
    let name = (params.get("name") || "").trim();
    let page = Math.max(1, parseInt(params.get("page") || "1", 10) || 1);
    const go = (n, p) => {
      const q = new URLSearchParams();
      if (n) q.set("name", n);
      if (p > 1) q.set("page", p);
      history.replaceState(null, "", "/bans" + (q.toString() ? "?" + q : ""));
      name = n; page = p;
      load();
    };
    lookupForm($("ban-search"), input, n => go(n, 1));
    clear.addEventListener("click", () => { input.value = ""; go("", 1); });
    async function load() {
      input.value = name;
      clear.hidden = !name;
      body.innerHTML = '<tr><td colspan="7" class="soft">Loading bans...</td></tr>';
      let r;
      try { r = await get(`/api/bans?page=${page}${name ? `&name=${encodeURIComponent(name)}` : ""}`); } catch { r = { status: 503, data: {} }; }
      if (!r.data.ok) {
        body.innerHTML = '<tr><td colspan="7">The server is not reachable right now. Try again in a moment.</td></tr>';
        $("pager").innerHTML = "";
        return;
      }
      const d = r.data;
      if (!d.bans.length) {
        body.innerHTML = `<tr><td colspan="7" class="soft">${name ? `No bans for ${esc(name)}.` : "No bans yet."}</td></tr>`;
      } else {
        body.innerHTML = d.bans.map(b => `<tr>
          <td class="num">#${b.id}</td>
          <td><a class="who" href="/player/${encodeURIComponent(b.name)}"><img src="${head(b.uuid, 24)}" alt="" loading="lazy">${esc(b.name)}</a></td>
          <td>${b.type === "tempban" ? "Temp ban" : "Ban"}</td>
          <td>${esc(b.reason)}</td>
          <td>${esc(date(b.created))}</td>
          <td>${b.expires < 0 ? "Never" : esc(date(b.expires))}</td>
          <td><span class="tag-state ${esc(b.status)}">${b.status === "revoked" ? "Unbanned" : b.status === "expired" ? "Ended" : "Active"}</span></td>
        </tr>`).join("");
      }
      $("pager").innerHTML = d.pages > 1 ? `
        <button class="btn quiet small" type="button" id="prev" ${d.page <= 1 ? "disabled" : ""}>Newer</button>
        <span class="soft">Page ${d.page} of ${d.pages} (${d.total} bans)</span>
        <button class="btn quiet small" type="button" id="next" ${d.page >= d.pages ? "disabled" : ""}>Older</button>` : `<span class="soft">${d.total} ${d.total === 1 ? "ban" : "bans"}</span>`;
      const prev = $("prev"), next = $("next");
      if (prev) prev.addEventListener("click", () => go(name, page - 1));
      if (next) next.addEventListener("click", () => go(name, page + 1));
    }
    load();
  }

  async function leaderboards() {
    const body = $("lb-body");
    if (!body) return;
    const BOARDS = [
      { id: "playtime", label: "Playtime", col: "Playtime", fmt: r => hours(r.playtime) },
      { id: "kills", label: "Kills", col: "Kills", fmt: r => r.kills.toLocaleString() },
      { id: "kd", label: "K/D", col: "K/D", fmt: r => r.kd.toFixed(2) },
      { id: "mobkills", label: "Mob kills", col: "Mob kills", fmt: r => r.mobKills.toLocaleString() }
    ];
    let data = null;
    let current = BOARDS.find(b => b.id === location.hash.slice(1)) || BOARDS[0];
    function draw() {
      $("lb-tabs").innerHTML = BOARDS.map(b => `<button class="tab" role="tab" type="button" aria-selected="${b.id === current.id}" data-id="${b.id}"><b>${b.label}</b></button>`).join("");
      $("lb-tabs").querySelectorAll(".tab").forEach(t => t.addEventListener("click", () => {
        current = BOARDS.find(b => b.id === t.dataset.id);
        history.replaceState(null, "", "#" + current.id);
        draw();
      }));
      $("lb-col").textContent = current.col;
      if (!data) return;
      const rows = data[current.id] || [];
      const medal = ["rank1", "rank2", "rank3"];
      $("podium").innerHTML = rows.slice(0, 3).map((r, i) => `<a class="spot ${medal[i]}" href="/player/${encodeURIComponent(r.name)}"><em>#${i + 1}</em><img src="${head(r.uuid, 72)}" alt="" loading="lazy"><b>${esc(r.name)}</b><span class="num">${esc(current.fmt(r))}</span></a>`).join("");
      body.innerHTML = rows.length ? rows.map((r, i) => `<tr>
        <td class="num">${i + 1}</td>
        <td><a class="who" href="/player/${encodeURIComponent(r.name)}"><img src="${head(r.uuid, 24)}" alt="" loading="lazy">${esc(r.name)}</a></td>
        <td class="val num">${esc(current.fmt(r))}</td>
        <td class="num">${r.kills.toLocaleString()}</td>
        <td class="num">${r.deaths.toLocaleString()}</td>
        <td class="num">${esc(hours(r.playtime))}</td>
      </tr>`).join("") : '<tr><td colspan="6" class="soft">Nobody on this board yet.</td></tr>';
      $("lb-note").textContent = current.id === "kd" ? "K/D only counts players with at least 10 kills." : `${data.players} players counted. Last updated ${ago(data.updated)}.`;
    }
    draw();
    let r;
    try { r = await get("/api/leaderboard"); } catch { r = { data: {} }; }
    if (!r.data.ok) {
      body.innerHTML = '<tr><td colspan="6">The server is not reachable right now. Try again in a moment.</td></tr>';
      return;
    }
    data = r.data;
    draw();
  }

  async function staff() {
    const box = $("staff");
    if (!box) return;
    let r;
    try { r = await get("/api/staff"); } catch { r = { data: {} }; }
    if (!r.data.ok) {
      box.innerHTML = '<div class="banner err">The server is not reachable right now. Try again in a moment.</div>';
      return;
    }
    const groups = [];
    for (const s of r.data.staff) {
      let g = groups.find(x => x.role === s.role);
      if (!g) groups.push(g = { role: s.role, name: s.roleName, people: [] });
      g.people.push(s);
    }
    if (!groups.length) {
      box.innerHTML = '<p class="soft">No staff listed yet.</p>';
      return;
    }
    box.innerHTML = groups.map(g => `
      <div class="staff-role"><h2>${esc(g.name)}</h2><span class="chip">${g.people.length}</span></div>
      <div class="staff-grid">${g.people.map(s => `<a class="staff-card" href="/player/${encodeURIComponent(s.name)}">
        <img src="https://mc-heads.net/body/${encodeURIComponent(s.uuid)}/96" alt="" loading="lazy">
        <b>${esc(s.name)}</b>
        <span class="dot ${s.online ? "on" : ""}">${s.online ? "Online" : "Offline"}</span>
      </a>`).join("")}</div>`).join("");
  }

  async function creators() {
    const box = $("creators");
    if (!box) return;
    let r;
    try { r = await get("/api/creators"); } catch { r = { data: {} }; }
    if (!r.data.ok) {
      box.innerHTML = '<div class="banner err">The server is not reachable right now. Try again in a moment.</div>';
      return;
    }
    const list = r.data.creators || [];
    if (!list.length) {
      box.innerHTML = '<p class="soft">No creators yet. Be the first!</p>';
      return;
    }
    const safe = u => /^https:\/\//i.test(u || "") ? u : "";
    box.innerHTML = `<div class="creator-grid">${list.map(c => {
      const channel = safe(c.channel);
      const liveUrl = safe(c.liveUrl);
      return `<div class="creator-card${c.live ? " is-live" : ""}">
        ${c.live && liveUrl ? `<a class="live-badge" href="${esc(liveUrl)}" target="_blank" rel="noopener nofollow">LIVE on ${esc(c.livePlatform || "stream")}</a>` : ""}
        <a href="/player/${encodeURIComponent(c.name)}"><img src="https://mc-heads.net/body/${encodeURIComponent(c.uuid)}/96" alt="" loading="lazy"></a>
        <b>${esc(c.name)}</b>
        <span class="chip">${esc(c.platform)}</span>
        <span class="soft">${Number(c.supporters) || 0} supporter${Number(c.supporters) === 1 ? "" : "s"}</span>
        <span class="soft">Code: <b>${esc(c.code)}</b></span>
        <div class="row">${channel ? `<a class="btn quiet" href="${esc(channel)}" target="_blank" rel="noopener nofollow">Channel</a>` : ""}<a class="btn quiet" href="/store?creator=${encodeURIComponent(c.code)}">Support</a></div>
      </div>`;
    }).join("")}</div>`;
  }

  creators();
  if ($("creators")) setInterval(creators, 60000);
  status();
  if ($("live-status")) setInterval(status, 30000);
  leaderboards();
  staff();
  profile();
  bans();
})();
