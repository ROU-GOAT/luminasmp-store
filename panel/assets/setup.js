(() => {
  const $ = id => document.getElementById(id);
  const token = location.hash.slice(1);
  history.replaceState(null, "", "/setup");
  let name = "";
  const post = async (data) => {
    try {
      const r = await fetch("/api/setup", { method: "POST", headers: { "Content-Type": "application/json", "X-Lumina": "1" }, body: JSON.stringify({ token, ...data }) });
      return await r.json();
    } catch {
      return { ok: false, error: "offline" };
    }
  };
  const msg = (text, ok) => { $("setup-msg").innerHTML = ""; const d = document.createElement("div"); d.className = "banner " + (ok ? "ok" : "err"); d.textContent = text; $("setup-msg").appendChild(d); };
  const ERR = { "setup-expired": "This link expired or was already used. Press the button in Discord again for a new one.", weak: "That password is too weak. Use at least 10 characters and not your Minecraft name.", "not-staff": "You are not staff anymore, so you cannot use the panel.", offline: "The server is not reachable right now. Try again in a moment.", closed: "The panel is not set up yet." };
  function check() {
    const a = $("setup-pass").value, b = $("setup-pass2").value;
    const len = a.length >= 10, nm = !name || !a.toLowerCase().includes(name.toLowerCase()), same = a.length > 0 && a === b;
    $("rule-len").className = len ? "ok" : "";
    $("rule-name").className = nm ? "ok" : "";
    $("rule-same").className = same ? "ok" : "";
    $("setup-btn").disabled = !(len && nm && same && name);
  }
  ["setup-pass", "setup-pass2"].forEach(id => $(id).addEventListener("input", check));
  (async () => {
    if (!token) {
      $("setup-intro").textContent = ERR["setup-expired"];
      return;
    }
    const r = await post({ check: true });
    if (!r.ok) {
      $("setup-intro").textContent = ERR[r.error] || ERR.offline;
      return;
    }
    name = r.name;
    $("setup-user").value = name;
    $("setup-intro").textContent = (r.reset ? "Pick a new password for " : "Create your staff panel account for ") + name + ". You will log in with your Minecraft name and this password, plus a code sent to your Discord DMs.";
    check();
  })();
  $("setup-form").addEventListener("submit", async e => {
    e.preventDefault();
    $("setup-btn").disabled = true;
    const r = await post({ password: $("setup-pass").value });
    if (r.ok) {
      $("setup-pass").value = $("setup-pass2").value = "";
      msg("Saved! You can log in now.", true);
      setTimeout(() => location.href = "/", 1600);
    } else {
      msg(ERR[r.error] || ERR.offline, false);
      check();
    }
  });
})();
