const RANKS = [
  {
    id: "vip", short: "VIP", name: "Lumina VIP", tag: "VIP", color: "#6fd3ff", price: "5.99",
    perks: ["VIP rank icon in chat, tab and above your head", "Lumina VIP role on Discord", "1 Cosmic and 1 Blade crate key every 30 days", "3 homes with /home (default players get 1)", "Aura cosmetic in 7 colours (/cosmetics)", "Footstep trails: sparkles, hearts, notes, flames, snow, cherry", "Reskins: Void Sword, Frost Fang and the Frostbreaker mace with a Glacial Shatter kill animation (/reskin)", "/anvil, /grindstone, /smithingtable every 20 min", "/crafting every 10 min, /string every 12 min"]
  },
  {
    id: "vipplus", short: "VIP+", name: "Lumina VIP+", tag: "VIP+", color: "#3ddc84", price: "8.99",
    perks: ["VIP+ rank icon in chat, tab and above your head", "Lumina VIP+ role on Discord", "2 Cosmic and 2 Blade crate keys every 30 days", "9 homes with /home", "Aura, Orbit and all basic trails (/cosmetics)", "Reskins: Void Sword, Frost Fang, Tidecaller and the Thornroot Maul with an Overgrowth kill animation", "/anvil, /grindstone, /smithingtable every 10 min", "/crafting every 5 min, /string every 8 min"]
  },
  {
    id: "mvp", short: "MVP", name: "Lumina MVP", tag: "MVP", color: "#ffd15c", price: "9.99", badge: "Best value",
    perks: ["MVP rank icon in chat, tab and above your head", "Lumina MVP role on Discord", "3 Cosmic and 3 Blade crate keys every 30 days", "16 homes with /home", "Aura, Orbit, Soul Fire and Ender trails (/cosmetics)", "6 kill effects: Firework, Thunder, Totem and more", "Reskins incl. Rose Saber and the Sunforged Hammer, whose kill drops a giant hammer from the sky", "Weekly Lumina Excavator: maxed 3x3 netherite pickaxe", "/anvil, /grindstone, /smithingtable every 5 min", "/crafting every 1 min, /string every 5 min", "Colours in chat"]
  },
  {
    id: "mvpplus", short: "MVP+", name: "Lumina MVP+", tag: "MVP+", color: "#ff4dff", price: "13.99",
    perks: ["MVP+ rank icon in chat, tab and above your head", "Lumina MVP+ role on Discord", "4 Cosmic and 4 Blade crate keys every 30 days", "Unlimited homes with /home", "Light Wings plus every cosmetic and kill effect", "Rainbow colour for all cosmetics", "Every reskin incl. the Void Monarch mace with a black hole Singularity kill animation", "Weekly Lumina Excavator: maxed 3x3 netherite pickaxe", "No cooldowns on /anvil, /grindstone, /smithingtable, /crafting and /string", "Colours and formatting in chat"]
  }
,
  {
    id: "cosmic_keys", short: "Cosmic Keys", name: "3 Cosmic Crate Keys", tag: "KEYS", color: "#a64dff", price: "2.99", keys: true, model: "cosmic_key",
    perks: ["Odds per key, exact:", "16 Bottles o' Enchanting: 22.00%", "16 Golden Carrots: 18.00%", "16 Iron Ingots: 16.00%", "4 Diamonds: 12.00%", "2 Golden Apples: 10.00%", "10 Crate Shards: 8.00%", "25 Crate Shards: 5.00%", "Totem of Undying: 4.00%", "Netherite Scrap: 2.50%", "Galaxy Trail (exclusive): 1.50%", "Supernova Kill Effect (exclusive): 1.00%", "Already own an exclusive? You get shards instead (60 shards = 1 key)", "Keys never expire. Open the crate at spawn"]
  },
  {
    id: "blade_keys", short: "Blade Keys", name: "3 Blade Crate Keys", tag: "KEYS", color: "#ff3d5a", price: "2.99", keys: true, model: "blade_key",
    perks: ["Odds per key, exact:", "16 Bottles o' Enchanting: 22.00%", "16 Iron Ingots: 18.00%", "16 Golden Carrots: 16.00%", "4 Diamonds: 12.00%", "8 Ender Pearls: 10.00%", "10 Crate Shards: 8.00%", "25 Crate Shards: 5.00%", "Netherite Scrap: 4.00%", "Totem of Undying: 2.50%", "Azurewake sword skin (exclusive): 1.50%", "Crimson Fang sword skin (exclusive): 1.00%", "Already own an exclusive? You get shards instead (60 shards = 1 key)", "Keys never expire. Open the crate at spawn"]
  }
];

const $ = id => document.getElementById(id);
const CODE = /^[A-Za-z0-9]{6}$/;
const params = new URLSearchParams(location.search);
const saved = (() => { try { return localStorage.getItem("lumina_code") || ""; } catch { return ""; } })();
let current = RANKS.find(r => r.id === location.hash.slice(1)) || RANKS[2];
let verified = null;
let checking = 0;
const model = Player3D.mount($("stage"), { name: "", yaw: -28 });
const keyView = typeof Item3D !== "undefined" ? Item3D.mount($("stage")) : null;

function esc(s) {
  return String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

function tabs() {
  $("tabs").innerHTML = RANKS.map(r => `<button class="tab" role="tab" type="button" aria-selected="${r.id === current.id}" data-id="${r.id}">${r.badge ? `<em>${r.badge}</em>` : ""}<b>${esc(r.short)}</b><span class="num">&euro;${r.price} / ${r.keys ? "3 keys" : "30 days"}</span></button>`).join("");
  $("tabs").querySelectorAll(".tab").forEach(b => b.addEventListener("click", () => {
    current = RANKS.find(r => r.id === b.dataset.id);
    history.replaceState(null, "", location.search + "#" + current.id);
    render();
  }));
}

function code() {
  return $("player").value.trim().toUpperCase();
}

let creatorCodes = null;
const creatorParam = (params.get("creator") || (() => { try { return localStorage.getItem("lumina_creator") || ""; } catch { return ""; } })()).toLowerCase();
$("creator").value = creatorParam;

function creator() {
  return $("creator").value.trim().toLowerCase();
}

async function loadCreators() {
  try {
    const r = await (await fetch("/api/creators", { cache: "no-store" })).json();
    creatorCodes = r && r.ok ? r.creators.map(c => ({ code: c.code, name: c.name })) : [];
  } catch {
    creatorCodes = [];
  }
  checkCreator();
}

function checkCreator() {
  const c = creator();
  const note = $("creator-note");
  try { localStorage.setItem("lumina_creator", c); } catch {}
  if (!c) {
    $("creator").removeAttribute("aria-invalid");
    note.innerHTML = 'Support a <a href="/creators">LuminaSMP creator</a>. It does not change the price.';
    return true;
  }
  if (creatorCodes === null) return true;
  const hit = creatorCodes.find(x => x.code === c);
  if (hit) {
    $("creator").removeAttribute("aria-invalid");
    note.innerHTML = `Supporting <b>${esc(hit.name)}</b>. Thank you!`;
    return true;
  }
  $("creator").setAttribute("aria-invalid", "true");
  note.innerHTML = 'No creator uses that code. Check the <a href="/creators">creator list</a> or leave it empty.';
  return false;
}

$("creator").addEventListener("input", checkCreator);

const NOTE = 'Join <b>play.luminasmp.xyz</b> and type <b>/store</b> to get your code. The rank always goes to the account that made it.';

function render() {
  tabs();
  $("rname").textContent = current.name;
  $("rank-bar").textContent = current.keys ? `crate.${current.id.replace("_keys", "")}` : `rank.${current.id}`;
  $("perks").innerHTML = current.perks.map(p => `<li>${esc(p)}</li>`).join("");
  $("price").innerHTML = `&euro;${current.price}<small>${current.keys ? "for 3 keys" : "for 30 days"}</small>`;
  $("duration").innerHTML = current.keys ? '<span class="chip">One-time</span><span class="soft">Keys never expire.</span>' : '<span class="chip">30 days</span><span class="soft">Does not renew on its own.</span>';
  $("buy").textContent = verified ? `Get ${current.name} for ${verified}` : `Get ${current.name}`;
  $("buy").disabled = !verified || !$("agree").checked;
  $("stage").style.setProperty("--aura", current.color + "55");
  const playerCanvas = $("stage").querySelector("canvas:not([data-item])");
  if (keyView) {
    keyView.show(current.keys ? current.model : null);
    if (playerCanvas) playerCanvas.style.display = current.keys ? "none" : "block";
  }
  document.querySelector(".stage-note").textContent = current.keys ? "Drag to turn the key." : "Drag to turn.";
  $("stage-tag").style.setProperty("--tc", current.color);
  $("stage-tag").innerHTML = current.keys ? `<span>${esc(current.name.replace(/^3 /, "").replace(/s$/, ""))}</span>` : `<img src="/badges/${current.id}.png" alt="[${esc(current.tag)}]" height="36"><span>${esc(verified || "Steve")}</span>`;
}

async function check() {
  const c = code();
  verified = null;
  $("player").removeAttribute("aria-invalid");
  if (!CODE.test(c)) {
    $("who-note").innerHTML = NOTE;
    model.setSkin("");
    render();
    return;
  }
  const id = ++checking;
  $("who-note").textContent = "Checking your code...";
  render();
  let r;
  try {
    r = await (await fetch(`/api/verify?code=${encodeURIComponent(c)}`, { cache: "no-store" })).json();
  } catch {
    r = { status: "offline" };
  }
  if (id !== checking) return;
  if (r.status === "ok" && r.paid) {
    verified = null;
    $("who-note").innerHTML = `This code was already used to buy a rank for <b>${esc(r.name)}</b>. Type <b>/store</b> in game for a new one.`;
  } else if (r.status === "ok") {
    verified = r.name;
    $("who-note").innerHTML = `Buying for <b>${esc(r.name)}</b>. This code is linked to that account.`;
    model.setSkin(r.name);
  } else if (r.status === "invalid") {
    $("player").setAttribute("aria-invalid", "true");
    $("who-note").innerHTML = "That code is wrong or expired. Type <b>/store</b> in game for a new one.";
    model.setSkin("");
  } else if (r.status === "closed") {
    $("who-note").textContent = "Checkout is not open yet. Please try again later.";
  } else {
    $("who-note").textContent = "The server is not reachable right now, so codes cannot be checked. Try again in a moment.";
  }
  render();
}

let timer;
$("player").value = (params.get("code") || saved).toUpperCase();
$("player").addEventListener("input", () => {
  try { localStorage.setItem("lumina_code", code()); } catch {}
  clearTimeout(timer);
  timer = setTimeout(check, 350);
});

let poll = null;

function field(label, value, id) {
  return `<div class="address"><span>${label}</span><b id="${id}">${esc(value)}</b><button class="btn quiet" type="button" data-copy="${id}">Copy</button></div>`;
}

function done(name) {
  clearInterval(poll);
  $("pay-body").innerHTML = `<div class="banner ok">Payment received! It was given to <b>${esc(name)}</b>. Have fun on LuminaSMP.</div>`;
  try { localStorage.removeItem("lumina_code"); } catch {}
}

async function pay() {
  if (!verified) {
    $("player").setAttribute("aria-invalid", "true");
    $("player").focus();
    return;
  }
  if (!$("agree").checked) {
    $("agree").focus();
    return;
  }
  if (!checkCreator()) {
    $("creator").focus();
    return;
  }
  const c = code();
  $("buy").disabled = true;
  $("buy").textContent = "Preparing checkout...";
  let r;
  try {
    r = await (await fetch(`/api/reserve?rank=${current.id}&code=${encodeURIComponent(c)}${creator() ? `&creator=${encodeURIComponent(creator())}` : ""}`, { cache: "no-store" })).json();
  } catch {
    r = { status: "offline" };
  }
  render();
  $("pay").hidden = false;
  clearInterval(poll);
  if (r.status === "paid") return done(r.name);
  if (r.status !== "ok") {
    const why = { invalid: "That code is wrong or expired. Type /store in game for a new one.", closed: "Checkout is not open yet. Please try again later." };
    $("pay-body").innerHTML = `<div class="banner err">${why[r.status] || "The server is not reachable right now. Nothing was charged, try again in a moment."}</div>`;
    return;
  }
  $("pay-body").innerHTML = `
    <p>Send <b>&euro;${esc(r.amount)}</b> for <b>${esc(r.display)}</b> to the PayPal below. It goes to <b>${esc(r.name)}</b>.</p>
    <ol class="steps">
      <li>Open PayPal and choose <b>Send money</b>.</li>
      <li>Pick <b>Paying for an item or service</b> (Goods and Services).</li>
      <li>Send at least the exact amount in <b>EUR</b> and paste the note below.</li>
    </ol>
    ${field("PayPal", r.email, "pay-email")}
    ${field("Amount", r.amount + " EUR", "pay-amount")}
    ${field("Note (required)", r.note, "pay-note")}
    <p class="warn">Without the note we cannot tell who paid, and the rank is not given automatically. Your code stays reserved for 72 hours. All sales are final, see the <a href="/terms" target="_blank">Terms</a>.</p>
    <div class="row"><a class="btn" href="https://www.paypal.com/myaccount/transfer/homepage/pay" target="_blank" rel="noopener">Open PayPal</a></div>
    <p class="wait"><span class="dot"></span>Waiting for your payment. You can keep this page open, it updates on its own.</p>`;
  $("pay-body").querySelectorAll("[data-copy]").forEach(b => b.addEventListener("click", async () => {
    const t = $(b.dataset.copy).textContent.replace(/ EUR$/, "");
    try { await navigator.clipboard.writeText(t); b.textContent = "Copied"; setTimeout(() => (b.textContent = "Copy"), 1500); } catch {}
  }));
  $("pay").scrollIntoView({ behavior: "smooth", block: "start" });
  poll = setInterval(async () => {
    try {
      const s = await (await fetch(`/api/verify?code=${encodeURIComponent(c)}`, { cache: "no-store" })).json();
      if (s.status === "ok" && s.paid) done(s.name);
    } catch {}
  }, 6000);
}

$("buy").addEventListener("click", pay);
$("agree").addEventListener("change", render);

addEventListener("hashchange", () => {
  const r = RANKS.find(x => x.id === location.hash.slice(1));
  if (r) { current = r; render(); }
});

render();
check();
loadCreators();
["vip", "vipplus", "mvp", "mvpplus"].forEach(id => { const i = new Image(); i.src = `/badges/${id}.png`; });
