(() => {
  const here = location.pathname.replace(/\.html$/, "").replace(/(.)\/$/, "$1");
  const add = (nav, href, label) => {
    if (!nav || nav.querySelector(`a[href="${href}"]`)) return;
    const a = document.createElement("a");
    a.href = href;
    a.textContent = label;
    if (nav.classList.contains("nav") && (here === href || here.startsWith(href + "/"))) a.setAttribute("aria-current", "page");
    nav.appendChild(a);
  };
  const top = document.querySelector(".top .nav");
  const foot = document.querySelector(".foot nav");
  add(top, "/bans", "Bans");
  add(top, "/leaderboards", "Leaderboards");
  add(top, "/creators", "Creators");
  add(foot, "/leaderboards", "Leaderboards");
  add(foot, "/staff", "Staff");
  add(foot, "/creators", "Creators");
  add(foot, "/player", "Player lookup");
  add(foot, "/bans", "Ban list");
  add(foot, "/terms", "Terms");
  const cur = top && top.querySelector("[aria-current]");
  if (cur) top.scrollLeft = cur.offsetLeft - top.offsetLeft - 16;
  const smalls = document.querySelectorAll(".foot small");
  const last = smalls[smalls.length - 1];
  if (last) last.innerHTML = 'Payments are processed by PayPal. All sales are final, see the <a href="/terms">Terms of Service</a>.';
})();
