const SITE = {
  name: "LuminaSMP",
  ip: "play.luminasmp.xyz",
  version: "1.21.11",
  discord: "https://discord.gg/4kFy8hZep7"
};

const PAGES = [
  ["/", "Home"],
  ["/store", "Store"],
  ["/join", "How to join"],
  ["/rules", "Rules"],
  ["/support", "Support"]
];

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} }
};
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
if (store.get("lumina_fx") === "off") document.documentElement.classList.add("no-fx");
const fxOn = () => !document.documentElement.classList.contains("no-fx") && !reduced;

function esc(s) {
  return String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

function rng(seed) {
  return () => {
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function chrome() {
  const here = location.pathname.replace(/\/index\.html$/, "/").replace(/\.html$/, "").replace(/(.)\/$/, "$1") || "/";
  const fonts = document.createElement("link");
  fonts.rel = "stylesheet";
  fonts.href = "https://fonts.googleapis.com/css2?family=Jersey+25&family=Pixelify+Sans:wght@400;700&display=swap";
  document.head.appendChild(fonts);
  const skip = document.createElement("a");
  skip.className = "skip";
  skip.href = "#main";
  skip.textContent = "Skip to content";
  const discord = SITE.discord ? `<a class="btn small alt" href="${esc(SITE.discord)}" target="_blank" rel="noopener noreferrer">Discord</a>` : "";
  const top = document.createElement("header");
  top.className = "top";
  top.innerHTML = `<div class="wrap"><a class="brand" href="/" aria-label="${SITE.name} home"><img src="/logo.png" alt="" width="44" height="44"><span>${SITE.name}</span></a><nav class="nav" aria-label="Main">${PAGES.map(([h, n]) => `<a href="${h}"${h === here ? ' aria-current="page"' : ""}>${n}</a>`).join("")}</nav><button class="fx-toggle" type="button" aria-label="Snow and effects" aria-pressed="${fxOn()}" title="Snow and effects"><svg viewBox="0 0 9 9" shape-rendering="crispEdges" fill="currentColor"><rect x="4" y="0" width="1" height="9"/><rect x="0" y="4" width="9" height="1"/><rect x="1" y="1" width="1" height="1"/><rect x="7" y="1" width="1" height="1"/><rect x="1" y="7" width="1" height="1"/><rect x="7" y="7" width="1" height="1"/><rect x="2" y="2" width="1" height="1"/><rect x="6" y="2" width="1" height="1"/><rect x="2" y="6" width="1" height="1"/><rect x="6" y="6" width="1" height="1"/><rect x="3" y="1" width="3" height="1"/><rect x="3" y="7" width="3" height="1"/></svg></button>${discord}</div>`;
  document.body.prepend(skip, top);
  const main = document.querySelector("main");
  if (main) main.id = "main";
  const foot = document.createElement("footer");
  foot.className = "foot";
  const dl = SITE.discord ? `<a href="${esc(SITE.discord)}" target="_blank" rel="noopener noreferrer">Discord</a>` : "";
  foot.innerHTML = `<div class="wrap"><nav aria-label="More">${dl}<a href="/store">Store</a><a href="/rules">Rules</a><a href="/support">Support</a></nav><small>${SITE.name} is not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.</small><small>Payments are processed by PayPal. Ranks are delivered automatically to the username entered at checkout.</small></div>`;
  document.body.appendChild(foot);
  top.querySelector(".fx-toggle").addEventListener("click", e => {
    const off = document.documentElement.classList.toggle("no-fx");
    store.set("lumina_fx", off ? "off" : "on");
    e.currentTarget.setAttribute("aria-pressed", String(!off));
    if (!off) snowfall.start();
  });
}

function caveScene(c, seed, palette) {
  const g = c.getContext("2d");
  const w = c.width = 256, h = c.height = 192;
  const r = rng(seed);
  const [deep, wall, wall2, crystal, crystal2, glow] = palette;
  g.fillStyle = deep;
  g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) {
    const n = r();
    if (n < 0.18) { g.fillStyle = n < 0.06 ? wall2 : "#1a0a2c"; g.fillRect(x, y, 4, 4); }
  }
  const sideWall = (left) => {
    let width = 18 + r() * 14;
    for (let y = 0; y < h; y += 2) {
      width += (r() - 0.5) * 6;
      width = Math.max(10, Math.min(46, width));
      g.fillStyle = wall;
      g.fillRect(left ? 0 : w - width, y, width, 2);
      g.fillStyle = wall2;
      g.fillRect(left ? width - 3 : w - width, y, 3, 2);
    }
  };
  sideWall(true);
  sideWall(false);
  for (let i = 0; i < 22; i++) {
    const x = Math.floor(r() * w), len = 6 + Math.floor(r() * 26);
    for (let k = 0; k < len; k++) {
      const half = Math.max(0, Math.floor((len - k) / 6));
      g.fillStyle = k > len - 3 ? wall2 : wall;
      g.fillRect(x - half, k, half * 2 + 1, 1);
    }
  }
  for (let i = 0; i < 14; i++) {
    const x = Math.floor(r() * w), len = 5 + Math.floor(r() * 16);
    for (let k = 0; k < len; k++) {
      const half = Math.max(0, Math.floor((len - k) / 5));
      g.fillStyle = wall;
      g.fillRect(x - half, h - k, half * 2 + 1, 1);
    }
  }
  for (let i = 0; i < 18; i++) {
    const side = r() < 0.5;
    const x = side ? 6 + Math.floor(r() * 30) : w - 36 + Math.floor(r() * 30);
    const y = 14 + Math.floor(r() * (h - 28));
    const halo = g.createRadialGradient(x, y, 0, x, y, 14);
    halo.addColorStop(0, glow + "66");
    halo.addColorStop(1, glow + "00");
    g.fillStyle = halo;
    g.fillRect(x - 14, y - 14, 28, 28);
    const shards = 2 + Math.floor(r() * 3);
    for (let k = 0; k < shards; k++) {
      const sx = x + (k - shards / 2) * 2 + Math.floor(r() * 2);
      const sh = 3 + Math.floor(r() * 6);
      const lean = r() < 0.5 ? -1 : 1;
      for (let j = 0; j < sh; j++) {
        const ox = Math.floor(j / 3) * lean * (k % 2 ? 1 : 0);
        g.fillStyle = j === sh - 1 ? "#ffffff" : j > sh - 3 ? crystal2 : crystal;
        g.fillRect(sx + ox, y - j, j < sh - 2 ? 2 : 1, 1);
      }
    }
    g.fillStyle = wall2;
    g.fillRect(x - shards - 1, y + 1, shards * 2 + 4, 1);
  }
  for (let i = 0; i < 70; i++) {
    g.fillStyle = r() < 0.5 ? crystal : glow;
    g.globalAlpha = 0.3 + r() * 0.5;
    g.fillRect(Math.floor(r() * w), Math.floor(r() * h), 1, 1);
  }
  g.globalAlpha = 1;
  const vg = g.createRadialGradient(w / 2, h / 2, 30, w / 2, h / 2, w * 0.7);
  vg.addColorStop(0, "rgba(13,0,23,0)");
  vg.addColorStop(1, "rgba(13,0,23,0.55)");
  g.fillStyle = vg;
  g.fillRect(0, 0, w, h);
}

function scenes() {
  const wrapEl = document.createElement("div");
  wrapEl.className = "scenes";
  wrapEl.setAttribute("aria-hidden", "true");
  const sets = {
    cave: [11, ["#14061f", "#241040", "#33185a", "#b56cff", "#e7b6ff", "#7a2fd6"]],
    geode: [29, ["#120620", "#2a0f45", "#3d1766", "#ff6bf0", "#ffd0fa", "#c23ad6"]],
    deep: [47, ["#0b0518", "#1a0f38", "#25165a", "#6fd3ff", "#d2f3ff", "#3570c9"]]
  };
  const canv = {};
  Object.entries(sets).forEach(([name, [seed, pal]]) => {
    const c = document.createElement("canvas");
    caveScene(c, seed, pal);
    canv[name] = c;
    wrapEl.appendChild(c);
  });
  canv.cave.classList.add("on");
  document.body.prepend(wrapEl);
  const tagged = document.querySelectorAll("[data-scene]");
  if (!tagged.length || !("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver(es => {
    es.forEach(e => {
      if (!e.isIntersecting) return;
      const name = e.target.dataset.scene;
      Object.entries(canv).forEach(([n, c]) => c.classList.toggle("on", n === name));
    });
  }, { rootMargin: "-45% 0px -45% 0px" });
  tagged.forEach(t => io.observe(t));
}

function island(g, r, x0, y0, iw, trees) {
  const rocks = ["#4928c2", "#5a35d6", "#3a1c9a", "#6a47e6", "#2d1480", "#7d5cf0"];
  const depthAt = x => Math.max(1, Math.floor((iw / 2 - Math.abs(x - iw / 2)) * (1.05 + r() * 0.35)));
  for (let x = 0; x < iw; x++) {
    const d = depthAt(x);
    for (let y = 0; y < d; y++) {
      g.fillStyle = rocks[Math.floor(r() * rocks.length)];
      g.fillRect(x0 + x, y0 + 2 + y, 1, 1);
    }
    if (r() < 0.25) { g.fillStyle = "#ff4dff"; g.fillRect(x0 + x, y0 + 2 + Math.floor(r() * d), 1, 1); }
    g.fillStyle = "#c4b8f0"; g.fillRect(x0 + x, y0 + 1, 1, 1);
    g.fillStyle = "#f4f2ff"; g.fillRect(x0 + x, y0, 1, 1);
  }
  for (let t = 0; t < trees; t++) {
    const tx = x0 + 2 + Math.floor(r() * (iw - 4)), th = 5 + Math.floor(r() * 4);
    for (let k = 0; k < th; k++) {
      const half = Math.floor(k / 2);
      g.fillStyle = k % 3 === 0 ? "#f4f2ff" : "#6a2fe0";
      g.fillRect(tx - half, y0 - th + k, half * 2 + 1, 1);
    }
  }
}

function skyAndGround() {
  const main = document.querySelector("main.has-sky");
  if (!main) return;
  const hero = main.querySelector(".hero-zone");
  const clip = document.createElement("div");
  clip.className = "sky-clip";
  clip.setAttribute("aria-hidden", "true");
  const sky = document.createElement("canvas");
  clip.appendChild(sky);
  const ground = document.createElement("canvas");
  ground.className = "ground-art";
  ground.setAttribute("aria-hidden", "true");
  main.prepend(clip, ground);
  const P = 5;
  function draw() {
    const H = hero.offsetTop + hero.offsetHeight + 40;
    clip.style.height = H + "px";
    const w = sky.width = Math.ceil(innerWidth / P);
    const h = sky.height = Math.ceil(H / P);
    const g = sky.getContext("2d");
    const r = rng(3);
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, "#0c0418");
    grd.addColorStop(0.6, "#22093d");
    grd.addColorStop(1, "#3a0f5e");
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < w * h / 70; i++) {
      g.fillStyle = r() < 0.15 ? "#ff8af8" : r() < 0.5 ? "#8f78d8" : "#f4f2ff";
      g.globalAlpha = 0.35 + r() * 0.65;
      g.fillRect(Math.floor(r() * w), Math.floor(r() * h * 0.85), 1, 1);
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 7; i++) {
      const cx = Math.floor(r() * w), cy = Math.floor(h * (0.12 + r() * 0.5)), cw = 16 + Math.floor(r() * 26);
      g.fillStyle = "rgba(73,40,194,0.22)";
      g.fillRect(cx, cy, cw, 3);
      g.fillRect(cx + 4, cy - 2, cw - 10, 2);
    }
    const mx = Math.floor(w * 0.63), my = 3, ms = 16;
    g.fillStyle = "rgba(234,128,252,0.10)";
    g.fillRect(mx - 6, my - 6, ms + 12, ms + 12);
    g.fillStyle = "rgba(234,128,252,0.10)";
    g.fillRect(mx - 3, my - 3, ms + 6, ms + 6);
    g.fillStyle = "#fbe8ff";
    g.fillRect(mx, my, ms, ms);
    g.fillStyle = "#e0c2f5";
    [[3, 4, 4], [11, 3, 3], [6, 11, 5], [13, 12, 2], [2, 14, 2]].forEach(([a, b, s]) => g.fillRect(mx + a, my + b, s, s));
    g.fillStyle = "#c79be6";
    g.fillRect(mx + ms - 3, my, 3, ms);
    g.fillRect(mx, my + ms - 3, ms, 3);
    const spots = innerWidth < 900 ? [[0.02, 0.62, 16, 1], [0.78, 0.3, 20, 2]] : [[0.02, 0.62, 18, 1], [0.52, 0.2, 14, 1], [0.84, 0.22, 26, 2], [0.9, 0.62, 16, 1]];
    spots.forEach(([fx, fy, iw, t]) => island(g, r, Math.floor(w * fx), Math.floor(h * fy), iw, t));
    const gh = 38;
    ground.style.top = (H - 70) + "px";
    ground.style.height = gh * P + "px";
    ground.width = w;
    ground.height = gh;
    const q = ground.getContext("2d");
    q.clearRect(0, 0, w, gh);
    const layers = [["#2a1250", "#8f78d8", 0.08, 12], ["#1f0c3c", "#c4b8f0", 0.34, 9], ["#14061f", "#f4f2ff", 0.62, 5]];
    layers.forEach(([body, snow, base, amp], li) => {
      const ph = r() * 10;
      for (let x = 0; x < w; x++) {
        const top = Math.floor(gh * base + amp * (0.5 + 0.5 * Math.sin(x / (7 + li * 5) + ph) * Math.cos(x / (19 + li * 6) + ph)));
        q.fillStyle = snow; q.fillRect(x, top, 1, 1);
        q.fillStyle = body; q.fillRect(x, top + 1, 1, gh - top);
        if (r() < 0.05 + li * 0.03) {
          const th = 5 + Math.floor(r() * 6);
          for (let k = 0; k < th; k++) {
            const half = Math.floor(k / 2.2);
            q.fillStyle = k % 3 === 0 ? snow : li === 2 ? "#4928c2" : "#3a1c78";
            q.fillRect(x - half, top - th + k + 1, half * 2 + 1, 1);
          }
        }
        if (li === 2 && r() < 0.04) { q.fillStyle = "#ff4dff"; q.fillRect(x, top + 3 + Math.floor(r() * 6), 1, 1); }
      }
    });
    const gap = main.querySelector(".ground-gap");
    if (gap) gap.style.height = Math.max(120, gh * P - 110) + "px";
  }
  draw();
  let t;
  addEventListener("resize", () => { clearTimeout(t); t = setTimeout(draw, 150); });
  addEventListener("load", draw);
  document.fonts && document.fonts.ready.then(draw);
}

const snowfall = (() => {
  let c, g, flakes = [], running = false, w = 0, h = 0;
  const P = 3;
  function size() {
    w = c.width = Math.ceil(innerWidth / P);
    h = c.height = Math.ceil(innerHeight / P);
    flakes = Array.from({ length: Math.round(w * h / 900) }, () => ({ x: Math.random() * w, y: Math.random() * h, v: 0.15 + Math.random() * 0.35, d: Math.random() * 6, s: Math.random() < 0.2 ? 2 : 1 }));
  }
  function frame(t) {
    if (!fxOn()) { running = false; g.clearRect(0, 0, w, h); return; }
    g.clearRect(0, 0, w, h);
    for (const f of flakes) {
      f.y += f.v;
      const x = f.x + Math.sin(t / 1400 + f.d) * 3;
      if (f.y > h) { f.y = -2; f.x = Math.random() * w; }
      g.fillStyle = f.s === 2 ? "rgba(244,242,255,.85)" : "rgba(244,242,255,.6)";
      g.fillRect(Math.round(x), Math.round(f.y), f.s, f.s);
    }
    requestAnimationFrame(frame);
  }
  return {
    init() {
      c = document.createElement("canvas");
      c.className = "snowfall";
      c.setAttribute("aria-hidden", "true");
      document.body.appendChild(c);
      g = c.getContext("2d");
      size();
      addEventListener("resize", size);
      this.start();
    },
    start() {
      if (running || !fxOn() || !c) return;
      running = true;
      requestAnimationFrame(frame);
    }
  };
})();

const ICONS = {
  sword: ["..........##", ".........#ww", "........#wl#", ".......#wl#.", "..#...#wl#..", "..##.#wl#...", "...##wl#....", "...#g##.....", "..#gg#......", ".#gg#.......", "#gg#........", "##.........."],
  anvil: ["............", "############", "#dddddddddd#", "############", "...#dddd#...", "....#dd#....", "....#dd#....", "...######...", "..#dddddd#..", "..########..", "............", "............"],
  emerald: ["....####....", "...#gggg#...", "..#gwggggg#.", ".#gwwggggg#.", ".#gwgggggg#.", ".#ggggggdg#.", ".#gggggddg#.", "..#ggggdg#..", "...#gggg#...", "....####....", "............", "............"],
  string: ["............", "..w.........", "...w........", "...w....ww..", "....w..w..w.", ".....ww...w.", "..........w.", ".........w..", "....www.w...", "...w...w....", "...w........", "....ww......"],
  chat: ["############", "#llllllllll#", "#l##l###l#l#", "#llllllllll#", "#l####l##ll#", "#llllllllll#", "############", "...#l#......", "...##.......", "...#........", "............", "............"],
  shield: ["############", "#rrrrwwrrrr#", "#rrrrwwrrrr#", "#rrwwwwwwrr#", "#rrrrwwrrrr#", "#rrrrwwrrrr#", ".#rrrwwrrr#.", ".#rrrrrrrr#.", "..#rrrrrr#..", "...#rrrr#...", "....####....", "............"]
};
const ICON_COLORS = { "#": "#0d0017", w: "#f4f2ff", l: "#c79be6", g: "#3ddc84", d: "#6a47e6", r: "#bf40fa" };

function icons() {
  document.querySelectorAll("canvas[data-icon]").forEach(c => {
    const grid = ICONS[c.dataset.icon];
    if (!grid) return;
    c.width = 12; c.height = 12;
    const g = c.getContext("2d");
    const pal = Object.assign({}, ICON_COLORS, c.dataset.icon === "emerald" ? { d: "#1f9e5c" } : c.dataset.icon === "sword" ? { g: "#a86b3c", l: "#b9a6e8" } : {});
    grid.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch === ".") return;
      g.fillStyle = pal[ch] || "#fff";
      g.fillRect(x, y, 1, 1);
    }));
  });
}

function typer() {
  const el = document.querySelector("[data-typer]");
  if (!el) return;
  const lines = JSON.parse(el.dataset.typer);
  if (!fxOn()) { el.textContent = lines[lines.length - 1]; return; }
  let li = 0, ci = 0;
  function step() {
    const line = lines[li];
    el.textContent = line.slice(0, ci);
    if (ci < line.length) { ci++; setTimeout(step, 38); return; }
    if (li < lines.length - 1) { setTimeout(() => { li++; ci = 0; step(); }, 1300); }
  }
  step();
}

function glitch() {
  const logo = document.querySelector("[data-glitch]");
  if (!logo) return;
  setInterval(() => {
    if (!fxOn()) return;
    logo.classList.remove("glitch");
    void logo.offsetWidth;
    logo.classList.add("glitch");
  }, 5200);
}

function reveal() {
  const els = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) { els.forEach(e => e.classList.add("in")); return; }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.12 });
  els.forEach(e => io.observe(e));
}

function fills() {
  document.querySelectorAll("[data-ip]").forEach(e => { e.textContent = SITE.ip; });
  document.querySelectorAll("[data-version]").forEach(e => { e.textContent = SITE.version; });
  document.querySelectorAll("[data-discord]").forEach(a => {
    if (SITE.discord) { a.href = SITE.discord; a.target = "_blank"; a.rel = "noopener noreferrer"; } else { a.remove(); }
  });
  document.querySelectorAll("[data-copy-ip]").forEach(b => b.addEventListener("click", async () => {
    const label = b.textContent;
    try { await navigator.clipboard.writeText(SITE.ip); b.textContent = "Copied!"; } catch { b.textContent = SITE.ip; }
    setTimeout(() => { b.textContent = label; }, 1600);
  }));
}

chrome();
scenes();
skyAndGround();
icons();
fills();
typer();
glitch();
reveal();
snowfall.init();
