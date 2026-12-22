/* Smart Campus Parking web views. All mutations go through the Python domain. */
"use strict";
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const attr = esc;
const icons = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.8"/><rect x="14" y="3" width="7" height="7" rx="1.8"/><rect x="3" y="14" width="7" height="7" rx="1.8"/><rect x="14" y="14" width="7" height="7" rx="1.8"/>',
  map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3Z"/><path d="M9 3v15M15 6v15"/>',
  car: '<path d="m5 9 2-5h10l2 5M4 10h16a1 1 0 0 1 1 1v6H3v-6a1 1 0 0 1 1-1ZM5 17v3M19 17v3M6 13h2M16 13h2"/>',
  permit:
    '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18M7 14h4M7 17h7M16 13v4m-2-2h4"/>',
  people:
    '<path d="M15 21v-2a5 5 0 0 0-10 0v2M19 21v-2a5 5 0 0 0-3-4.6"/><circle cx="10" cy="7" r="4"/><path d="M16 3.5a4 4 0 0 1 0 7"/>',
  queue:
    '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3" cy="6" r=".7"/><circle cx="3" cy="12" r=".7"/><circle cx="3" cy="18" r=".7"/>',
  wallet:
    '<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 8V5a2 2 0 0 1 2-2h12v2M21 11h-5v5h5M17 13.5h1"/>',
  shield:
    '<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6Z"/><path d="m8 12 3 3 5-6"/>',
  gate: '<path d="M4 21V8h4v13M2 21h8M6 8V4h15v4H6M11 4l3 4M17 4l3 4M14 13h7M17 10l4 3-4 3"/>',
  test: '<path d="m5 12 4 4L19 6"/><circle cx="12" cy="12" r="10"/>',
  bell: '<path d="M5 16h14l-2-3V9a5 5 0 0 0-10 0v4ZM10 20h4"/>',
  settings:
    '<path d="M4 7h16M4 17h16"/><circle cx="8" cy="7" r="3"/><circle cx="16" cy="17" r="3"/>',
  arrow: '<path d="M4 12h15m-5-5 5 5-5 5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  logout: '<path d="M9 4H4v16h5M9 12h12m-5-5 5 5-5 5"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7v.2"/>',
  file: '<path d="M14 3H5v18h14V8Zm0 0v5h5M8 12h8M8 16h6"/>',
  download: '<path d="M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5"/>',
  refresh: '<path d="M20 8a8 8 0 1 0 .3 7M20 3v5h-5"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m3 7 9 6 9-6"/>',
  bolt: '<path d="m13 2-9 12h7l-1 8 10-13h-7Z"/>',
  eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  play: '<path d="m9 5 11 7-11 7Z"/>',
  code: '<path d="m7 7-5 5 5 5M17 7l5 5-5 5M14 4l-4 16"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  pin: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
  spark:
    '<path d="m12 2 2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8Z"/>',
  chart: '<path d="M4 3v17h17M8 16v-4M13 16V8M18 16V5"/>',
  link: '<path d="m9 15 6-6M8 17l-1 1a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0M16 7l1-1a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0"/>',
  qr: '<path d="M3 3h6v6H3ZM15 3h6v6h-6ZM3 15h6v6H3ZM15 15h2v2h-2ZM19 19h2v2h-2ZM19 13h2v2M13 19v2M13 13h2"/>',
  accessibility:
    '<circle cx="12" cy="4" r="2"/><path d="m5 9 7 2 7-2M12 11v5m0 0-4 6m4-6 4 6"/>',
};
const icon = (n) =>
  `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${icons[n] || icons.grid}</svg>`;
let state = null,
  page = "overview",
  busy = false,
  testItems = [],
  acceptancePlans = [],
  testFilter = "all",
  testQuery = "",
  testJob = null,
  testTimer = null,
  testPollBusy = null,
  refreshTimer = null,
  lastState = "",
  activeScenario = null;
const isAdmin = () => state?.user.role === "AdministrationSystem";
const isGuard = () =>
  ["AdministrationSystem", "SecurityGuard"].includes(state?.user.role);
const isOfficer = () =>
  ["AdministrationSystem", "EnforcementOfficer"].includes(state?.user.role);
const isMember = () => state?.user.role === "UniversityMember";
const isGuest = () => state?.user.role === "GuestUser";
const roleName = () =>
  ({
    AdministrationSystem: "Administrator",
    SecurityGuard: "Security",
    EnforcementOfficer: "Enforcement",
    UniversityMember: "University member",
    GuestUser: "Guest",
  })[state?.user.role] || "Campus";
const nice = (s) =>
  String(s || "")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
const fmt = (d) =>
  d
    ? new Intl.DateTimeFormat("en-GB", {
        timeZone: "Africa/Cairo",
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(d))
    : "—";
const shortDate = (d) =>
  d
    ? new Intl.DateTimeFormat("en-GB", {
        timeZone: "Africa/Cairo",
        day: "2-digit",
        month: "short",
        year: "numeric",
      }).format(new Date(d))
    : "—";
const initials = (n) =>
  String(n)
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("");
const now = () => new Date(state?.now || Date.now());
function inputDate(d) {
  return new Date(d).toISOString().slice(0, 16);
}
const badge = (status, label) =>
  `<span class="badge ${["rejected", "cancelled", "failed", "error", "overdue", "denied"].includes(status) ? "red" : ["pending", "held", "under_review", "suspended", "running"].includes(status) ? "amber" : ["expired", "inactive", "skipped", "used"].includes(status) ? "neutral" : ""}">${esc(label || nice(status))}</span>`;
function btn(label, action, data = {}, type = "subtle", symbol = "arrow") {
  return `<button class="btn ${type}" data-action="${attr(action)}" data-payload="${attr(JSON.stringify(data))}">${symbol ? icon(symbol) : ""}${esc(label)}</button>`;
}
function navButton(label, target, symbol = "arrow", type = "subtle") {
  return `<button class="btn ${type}" data-nav="${attr(target)}">${icon(symbol)}${esc(label)}</button>`;
}
function detail(label, value) {
  return `<div class="detail"><dt>${esc(label)}</dt><dd>${value ?? "—"}</dd></div>`;
}
function empty(title, description, action = "") {
  return `<div class="empty"><span class="round-icon">${icon("spark")}</span><h3>${esc(title)}</h3><p>${esc(description)}</p>${action}</div>`;
}
function note(text) {
  return `<div class="help-note">${icon("info")}<div>${text}</div></div>`;
}
function pageHeader(eyebrow, title, description, actions = "") {
  return `<header class="page-header"><div><div class="eyebrow">${icon("spark")}${esc(eyebrow)}</div><h1>${esc(title)}</h1><p>${esc(description)}</p></div><div class="header-actions">${actions}</div></header>`;
}
function card(title, sub, content, actions = "", symbol = "file") {
  return `<article class="glass record-card tilt"><div class="record-top"><div><span class="round-icon">${icon(symbol)}</span><h2>${esc(title)}</h2><p>${esc(sub)}</p></div>${actions}</div>${content}</article>`;
}
async function api(path, data, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);
  try {
    const response = await fetch("/api/" + path, {
      credentials: "same-origin",
      signal: controller.signal,
      ...options,
      ...(data !== undefined
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
          }
        : {}),
    });
    const result = await response.json();
    if (!response.ok) {
      const error = new Error(
        result.error || "Could not complete the request.",
      );
      error.status = response.status;
      throw error;
    }
    return result;
  } finally {
    clearTimeout(timeout);
  }
}
function toast(message, error = false) {
  const el = document.createElement("div");
  el.className = "toast" + (error ? " error" : "");
  el.innerHTML =
    icon(error ? "info" : "check") + `<span>${esc(message)}</span>`;
  $("#toasts").append(el);
  setTimeout(() => el.remove(), error ? 8000 : 5500);
}
function footer() {
  return `<footer class="footer"><span><i class="live-dot"></i>Connected to your campus</span><span>Smart Campus Parking · Cairo University</span></footer>`;
}
function navigation() {
  const core = [
    ["overview", "Overview", "grid"],
    ["parking", "Live parking", "map"],
  ];
  if (isMember())
    core.push(
      ["vehicles", "My vehicles", "car"],
      ["permits", "Digital permits", "permit"],
      ["guests", "Guests & visitors", "people"],
      ["waitlist", "Waitlist & offers", "queue"],
      ["fines", "Fines & payments", "wallet"],
    );
  if (isGuest()) core.push(["guests", "My visits", "people"]);
  const ops = [];
  if (isGuard())
    ops.push(
      ["gates", "Gate control", "gate"],
      ["sensors", "Occupancy & sensors", "bolt"],
      ["guest-review", "Guest reviews", "people"],
      ["audit", "Access & audit log", "file"],
    );
  if (isOfficer()) ops.push(["enforcement", "Enforcement", "shield"]);
  if (isAdmin()) ops.unshift(["reviews", "Permit & license review", "permit"]);
  if (isAdmin())
    ops.push(
      ["admin", "Administration", "settings"],
      ["reports", "Reports & insights", "chart"],
    );
  const tools = [
    ["rules", "Parking guide", "map"],
    ["notifications", "Inbox & notifications", "bell"],
    ["profile", "My account", "settings"],
  ];
  return { core, ops, tools };
}
function shell() {
  const nav = navigation(),
    all = [...nav.core, ...nav.ops, ...nav.tools],
    current = all.find((n) => n[0] === page) || all[0];
  const renderNav = (items) =>
    items
      .map(
        ([id, title, sym]) =>
          `<button class="nav-item ${page === id ? "active" : ""}" data-nav="${id}" ${page === id ? 'aria-current="page"' : ""}>${icon(sym)}<span>${title}</span>${id === "notifications" && state.notifications.length ? `<span class="count">${state.notifications.length}</span>` : ""}</button>`,
      )
      .join("");
  $("#app").innerHTML =
    `<div class="shell"><aside class="sidebar"><a href="#overview" class="brand" data-nav="overview"><span class="brand-mark">P</span><span><strong>Smart Campus<br>Parking</strong><small>Your campus, connected</small></span></a><div class="workspace-label">Your workspace</div><nav class="nav-group" aria-label="Main">${renderNav(nav.core)}</nav>${nav.ops.length ? `<div class="workspace-label" style="margin-top:24px">Campus operations</div><nav class="nav-group" aria-label="Operations">${renderNav(nav.ops)}</nav>` : ""}<div class="workspace-label" style="margin-top:24px">Explore</div><nav class="nav-group" aria-label="Tools">${renderNav(nav.tools)}</nav><div class="sidebar-bottom"><div class="system-note"><div class="eyebrow"><i class="live-dot"></i>Campus is connected</div><span>Everything in its place.</span><p>Live spaces. Simple arrivals.<br>A little less circling.</p></div><div class="user-block"><div class="avatar">${esc(initials(state.user.name))}</div><div><strong>${esc(state.user.name.split(" ").slice(0, 2).join(" "))}</strong><small>${roleName()}</small></div><button class="icon-button" data-action="logout" title="Sign out" aria-label="Sign out">${icon("logout")}</button></div></div></aside><main class="main"><div class="topbar"><button class="icon-button mobile-menu" data-action="toggle-nav" aria-label="Toggle navigation">${icon("menu")}</button><div class="breadcrumb">Workspace ${icon("chevron")}<span id="breadcrumb-title">${current[1]}</span></div><div class="topbar-right"><button class="search-button" data-action="palette">${icon("search")}<span>Find something</span><kbd>Ctrl K</kbd></button><time id="campus-clock">${fmt(state.now)}</time><button class="icon-button ${state.notifications.length ? "has-notice" : ""}" data-nav="notifications" title="Notifications" aria-label="Notifications">${icon("bell")}</button><div class="avatar">${esc(initials(state.user.name))}</div></div></div><div class="page" id="page"></div></main></div>`;
  renderPage();
}
function navigate(target) {
  if (!state) return;
  const allowed = Object.values(navigation())
    .flat()
    .map((n) => n[0]);
  page = allowed.includes(target) ? target : "overview";
  history.replaceState(null, "", "#" + page);
  $(".shell")?.classList.remove("nav-open");
  const current = Object.values(navigation())
    .flat()
    .find((n) => n[0] === page);
  $$(".nav-item").forEach((n) => {
    n.classList.toggle("active", n.dataset.nav === page);
    if (n.dataset.nav === page) n.setAttribute("aria-current", "page");
    else n.removeAttribute("aria-current");
  });
  if ($("#breadcrumb-title")) $("#breadcrumb-title").textContent = current[1];
  renderPage();
  window.scrollTo({ top: 0, behavior: "instant" });
  void refresh(true);
}
async function refresh(render = true) {
  let fresh;
  try {
    fresh = await api("state");
  } catch (e) {
    if (!state) return;
    if (e.status === 400 || e.status === 401) {
      clearInterval(refreshTimer);
      state = null;
      login();
      toast("Your session ended. Please sign in again.", true);
    }
    return;
  }
  try {
    state = fresh;
    if (fresh.registration_required) {
      onboarding();
      return;
    }
    // Clock and auto-closing barriers update without remounting focused controls.
    const stable = JSON.stringify({ ...fresh, now: undefined });
    if ($("#campus-clock")) $("#campus-clock").textContent = fmt(fresh.now);
    if (
      render &&
      stable !== lastState &&
      !$("#modal").open &&
      !$("#palette:not([hidden])") &&
      !busy
    ) {
      renderPage();
    }
    lastState = stable;
  } catch (e) {
    console.error("Workspace refresh failed", e);
    toast("Could not refresh this view. Try another workspace.", true);
  }
}
function renderPage() {
  if (page === "tests") {
    page = "overview";
    history.replaceState(null, "", "#overview");
  }
  if (!$("#page")) return;
  if (page === "scanner" && $("#camera-workspace")) {
    window.CameraScan?.update(state);
    return;
  }
  const views = {
    overview,
    parking,
    vehicles,
    permits,
    guests,
    waitlist,
    fines,
    gates,
    sensors,
    "guest-review": guestReview,
    audit,
    enforcement,
    reviews,
    admin: administration,
    reports,
    rules,
    notifications,
    profile,
    scanner: () => window.CameraScan?.view(state) || "",
  };
  $("#page").innerHTML = (views[page] || overview)() + footer();
  window.campusEffects?.refresh();
  window.ParkingWorld?.mount(state);
  window.CameraScan?.mount(page, state);
  if (page === "tests" && !testItems.length) loadTests();
}
function login(guest = false) {
  window.CameraScan?.logout();
  state = null;
  clearInterval(refreshTimer);
  $("#modal").close();
  $("#app").innerHTML =
    `<main class="login"><section class="login-story"><div class="brand"><span class="brand-mark">P</span><span><strong>Smart Campus Parking</strong><small>Cairo University</small></span></div><div class="eyebrow"><i class="live-dot"></i>A smarter way to arrive</div><h1>Less circling.<br>More <em>possibility.</em></h1><p>Your next space. Your campus pass. Your whole journey, beautifully connected in one place.</p><div class="login-bottom"><span>Designed around your day.</span><span>Connected. Considered. Campus.</span></div></section><section class="glass login-card tilt"><div class="eyebrow">${icon(guest ? "people" : "shield")}${guest ? "Guest access" : "Your campus starts here"}</div><h2>${guest ? "A warm welcome." : "Welcome back."}</h2><p>${guest ? "Create a temporary account to request your visit." : "Sign in to find your space and get on with your day."}</p><form id="login-form" data-guest="${guest}"><div class="form-fields">${guest ? `<div class="field"><label for="login-name">Full name</label><input id="login-name" name="name" autocomplete="name" placeholder="e.g. Omar Ali" required></div><div class="field"><label for="login-email">Email address</label><input id="login-email" name="email" type="email" autocomplete="email" placeholder="e.g. omar@example.com" required></div>` : `<div class="field"><label for="login-user">University ID or username</label><input id="login-user" name="username" autocomplete="username" placeholder="e.g. student or 20255078" required></div>`}<div class="field"><label for="login-password">${guest ? "Choose a password" : "Password"}</label><div class="password-wrap"><input id="login-password" name="password" type="password" autocomplete="${guest ? "new-password" : "current-password"}" placeholder="Enter your ${guest ? "new" : "campus"} password" required><button class="icon-button" type="button" data-action="password" title="Show password" aria-label="Show password">${icon("eye")}</button></div>${!guest ? "<small>Demo password · Campus-demo-2026</small>" : ""}</div></div><div class="form-error" id="login-error" role="alert"></div><button class="btn primary login-submit" type="submit">${guest ? "Create guest account" : "Sign in to your campus"}${icon("arrow")}</button></form>${
      !guest
        ? `<div class="login-divider">Explore a demo workspace</div><div class="demo-accounts">${[
            ["student", "Student", "car"],
            ["faculty", "Faculty", "permit"],
            ["staff", "Staff", "people"],
            ["admin", "Admin", "grid"],
            ["guard", "Security", "gate"],
            ["officer", "Officer", "shield"],
          ]
            .map(
              ([id, title, sym]) =>
                `<button class="demo-account" data-demo="${id}">${icon(sym)}${title}</button>`,
            )
            .join(
              "",
            )}</div><div class="login-footnote">Fictional campus accounts · Simulated university, gates & payments</div>`
        : ""
    }<div class="login-links"><button class="text-button" data-action="${guest ? "login-member" : "login-guest"}">${guest ? "Back to campus sign in" : "Visiting the campus?"}${icon("arrow")}</button>${!guest ? '<button class="text-button" data-action="new-member">New university member</button>' : ""}</div></section></main>`;
  window.campusEffects?.refresh();
}
function onboarding() {
  $("#app").innerHTML =
    `<div class="onboarding">${pageHeader("Your first visit", "Let’s get you moving.", "Your university identity is verified. Complete your parking profile and first vehicle.")}<section class="glass panel"><div class="help-note">${icon("shield")}<div><strong>${esc(state.user.name)}</strong><br>${esc(state.user.university_id)} · ${esc(state.user.email)}<br>No parking dashboard is shared before registration.</div></div><form id="onboarding-form"><div class="form-grid">${field({ name: "name", label: "Full name", value: state.user.name, full: true })}${vehicleFields()}</div><div class="form-error" role="alert"></div><div class="modal-footer">${btn("Sign out", "logout", {}, "subtle", "logout")}<button class="btn primary" type="submit">Complete registration ${icon("arrow")}</button></div></form></section></div>`;
}
async function signIn(d, guest = false) {
  const r = await api(guest ? "guest-register" : "login", d);
  state = await api("state");
  lastState = "";
  if (r.registration_required) onboarding();
  else {
    page =
      location.hash.slice(1) === "tests"
        ? "overview"
        : location.hash.slice(1) || "overview";
    shell();
    navigate(page);
    startRefresh();
  }
}
function startRefresh() {
  clearInterval(refreshTimer);
  refreshTimer = setInterval(() => {
    if (!document.hidden && !busy) refresh(true);
  }, 2000);
}
function stat(label, value, sub, sym = "grid", extra = "") {
  return `<article class="glass stat tilt"><div class="stat-top">${esc(label)}${icon(sym)}</div><div class="stat-value">${esc(value)}<small>${esc(sub)}</small>${extra}</div></article>`;
}
function campusMap() {
  const positions = [
    [180, 100],
    [385, 105],
    [180, 220],
    [385, 225],
  ];
  return `<div class="campus-map"><svg viewBox="0 0 600 290" role="img" aria-label="Schematic campus zone map. Select a zone to view live availability."><defs><linearGradient id="building" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#36513b" stop-opacity=".48"/><stop offset="1" stop-color="#13271a" stop-opacity=".8"/></linearGradient><radialGradient id="mapglow"><stop stop-color="#9cdbb1" stop-opacity=".1"/><stop offset="1" stop-color="#9cdbb1" stop-opacity="0"/></radialGradient></defs><ellipse cx="300" cy="145" rx="260" ry="140" fill="url(#mapglow)"/><g transform="translate(0,-5)"><path d="M70 180 300 45 535 177 300 300Z" fill="#5a835c04" stroke="#8ab8910f"/><path d="M43 156 300 10 563 157M70 210 300 75 535 207M120 238 350 105" fill="none" stroke="#8ab89115"/><path d="M55 180 300 40 547 180M300 40v235M55 180l245 135 247-135" fill="none" stroke="#a6d1ae1e"/><path d="M120 180 300 76 480 180 300 280Z" fill="none" stroke="#91bca11a" stroke-width="16"/><path class="map-path" d="M120 180 300 76 480 180 300 280Z" fill="none" stroke="#a5dab840" stroke-width="1"/><g transform="translate(255,108)"><path d="m0 30 45-26 45 26-45 27Z" fill="url(#building)" stroke="#99c5a337"/><path d="M0 30v35l45 26V57M90 30v35L45 91V57" fill="#a6cfa80a" stroke="#99c5a320"/><path d="m10 35 35-20 35 20" fill="none" stroke="#a5d4ad36"/><path d="M18 47v14m12-7v14m29-14v14m12-21v14" stroke="#a5d4ad33"/><text x="45" y="115" text-anchor="middle" fill="#6c9178" font-size="8" letter-spacing="2">CAMPUS CENTRE</text></g><g fill="#6b9c7330" stroke="#84b18b28">${[
    [80, 140],
    [114, 118],
    [475, 145],
    [510, 167],
    [355, 267],
    [240, 266],
    [165, 65],
    [420, 78],
  ]
    .map(
      ([x, y]) =>
        `<path d="m${x} ${y} 8-20 8 20-8 6Z"/><path d="M${x + 8} ${y + 4}v8"/>`,
    )
    .join("")}</g>${state.lots
    .slice(0, 4)
    .map((l, i) => {
      const [x, y] = positions[i % 4];
      return `<g class="map-parking" data-action="lot-detail" data-payload="${attr(JSON.stringify({ id: l.id }))}" tabindex="0" role="button" aria-label="${attr(l.name)} ${l.free} available" transform="translate(${x - 52},${y - 21})"><rect width="104" height="43" rx="10" fill="#13271be6" stroke="${l.free ? "#a4ddad55" : "#c49b6855"}"/><text x="52" y="17" text-anchor="middle">${esc(l.name)}</text><text class="map-n" x="52" y="31" text-anchor="middle">${l.free} / ${l.capacity} AVAILABLE</text></g>`;
    })
    .join(
      "",
    )}</g><text x="557" y="32" fill="#6a9277" font-size="9">N</text><path d="m560 43-3 9h6Z" fill="#6a9277"/></svg></div>`;
}
function digitalCard(p) {
  return `<div class="digital-card tilt"><div class="card-top"><span>Campus access</span>${icon("permit")}</div><div class="card-chip"></div><div class="card-title">${esc(p?.plate || "YOUR NEXT CHAPTER")}</div><div class="card-bottom"><span>${esc(state.user.name.toUpperCase())}</span><span>${p ? shortDate(p.expires) : "DIGITAL PARKING PASS"}</span></div></div>`;
}
function overview() {
  const generalLots = state.lots.filter((l) => l.zone !== "accessible");
  const free = generalLots.reduce((n, l) => n + l.free, 0),
    capacity = generalLots.reduce((n, l) => n + l.capacity, 0);
  const p =
    state.permits.find((p) => p.status === "issued") || state.permits.at(-1);
  const due = state.fines
    .filter((f) => ["unpaid", "overdue"].includes(f.status))
    .reduce((n, f) => n + Number(f.amount), 0);
  const pending =
    state.permits.filter((p) => p.status === "pending").length +
    state.guests.filter((g) => g.status === "pending").length;
  const quick = isMember()
    ? [
        [
          "Register a vehicle",
          "Keep your ride connected",
          "car",
          "vehicle-register",
        ],
        ["Request a pass", "Invite someone along", "people", "guest-request"],
        [
          "Your digital permit",
          "Ready when you are",
          "permit",
          "permit-request",
        ],
      ]
    : isGuest()
      ? [
          [
            "Plan your visit",
            "Send your host details",
            "people",
            "guest-request",
          ],
          ["My guest passes", "Your arrival, simplified", "qr", "nav:guests"],
          ["Parking guide", "Know before you go", "map", "nav:rules"],
        ]
      : [
          [
            "Review workspace",
            "Every decision, together",
            "shield",
            "nav:" +
              (isAdmin()
                ? "reviews"
                : isGuard()
                  ? "guest-review"
                  : "enforcement"),
          ],
          ["Live campus", "A clearer view of space", "map", "nav:parking"],
          ["Parking guide", "Campus parking rules", "map", "nav:rules"],
        ];
  return (
    pageHeader(
      "Your campus, at a glance",
      `Hello, ${state.user.name.split(" ")[0]}.`,
      "A little more space for what matters.",
      `${navButton("View live parking", "parking", "map", "primary")}`,
    ) +
    `<div class="stats">${stat("General spaces available", free, "of " + capacity + " total", "pin", badge("issued", "Live"))}${stat(isMember() ? "My vehicles" : "Connected zones", isMember() ? state.vehicles.length : state.lots.length, isMember() ? "of 2 registered" : "parking zones", "car")}${stat(isMember() ? "Permit status" : "Pending reviews", isMember() ? (p ? nice(p.status) : "Not yet") : pending, isMember() ? "your campus access" : "awaiting a decision", "permit")}${stat(isMember() ? "Outstanding fines" : "Your notifications", isMember() ? due : state.notifications.length, isMember() ? "EGP" : "in your inbox", isMember() ? "wallet" : "bell")}</div>` +
    `<div class="dashboard-grid"><section class="glass panel map-panel tilt"><div class="panel-header"><div><h2>Your campus, in real time.</h2><p>${state.lots.length} zones. One connected view.</p></div><span class="badge"><i class="live-dot"></i>Live availability</span></div>${campusMap()}<div class="map-footer"><div class="map-legend"><span><i class="legend-dot"></i>Available</span><span><i class="legend-dot full"></i>Full</span><span><i class="legend-dot accessible"></i>Accessible</span></div><span>${state.lots.length > 4 ? `4 of ${state.lots.length} zones · ` : ""}Schematic campus view</span></div></section><section class="glass panel permit-widget tilt"><div class="panel-header"><h2>${isMember() ? "Your digital permit" : isGuest() ? "Your campus invitation" : "Campus access"}</h2>${icon("spark")}</div>${digitalCard(isMember() ? p : null)}<div class="permit-status-line"><span class="round-icon">${icon(p?.status === "issued" ? "shield" : "clock")}</span><div>${isMember() ? (p ? `<strong style="font-weight:450">${nice(p.status)} permit</strong><div class="faint" style="font-size:9px">${p.status === "issued" ? "Valid until " + shortDate(p.expires) : p.status === "pending" ? "Your request is with the administration" : "Visit permits to see your next step"}</div>` : 'Your journey starts here.<div class="faint" style="font-size:9px">Register a vehicle, then apply for your pass.</div>') : 'Every arrival, considered.<div class="faint" style="font-size:9px">Secure access. Clear decisions. Connected spaces.</div>'}</div></div>${isMember() ? navButton(p ? "View my permit" : "Get your campus pass", "permits", "arrow", "subtle") : navButton(isGuard() ? "Open gate control" : "Explore live parking", isGuard() ? "gates" : "parking", "arrow", "subtle")}</section></div>` +
    `<div class="lot-strip">${state.lots.map((l) => `<button class="glass lot-mini tilt" data-action="lot-detail" data-payload="${attr(JSON.stringify({ id: l.id }))}"><div class="lot-mini-title">${esc(l.name)}<i class="live-dot"></i></div><div class="lot-mini-count">${l.free}<span>/ ${l.capacity} free</span></div><div class="bar"><span style="width:${(l.free / l.capacity) * 100}%"></span></div></button>`).join("")}</div>` +
    `<div class="dashboard-bottom"><section class="glass panel"><div class="panel-header"><div><h2>A smoother day starts here.</h2><p>Your most useful shortcuts, a tap away.</p></div>${icon("bolt")}</div><div class="quick-grid">${quick.map(([title, sub, sym, action]) => `<button class="quick-action" ${action.startsWith("nav:") ? `data-nav="${action.slice(4)}"` : `data-action="${action}"`}>${icon(sym)}<span>${title}<small>${sub}</small></span></button>`).join("")}</div></section><section class="glass panel"><div class="panel-header"><h2>Keeping you in the loop.</h2><button class="text-button" data-nav="notifications">View inbox ${icon("arrow")}</button></div>${
      state.notifications.length
        ? state.notifications
            .slice(0, 3)
            .map(
              (n) =>
                `<div class="activity-item"><span class="round-icon">${icon(n.channel === "email" ? "mail" : "bell")}</span><div><p>${esc(n.message)}</p><time>${fmt(n.time)}</time></div></div>`,
            )
            .join("")
        : `<div class="activity-item"><span class="round-icon">${icon("shield")}</span><div><p>You’re connected to your campus.</p><time>Your updates will arrive here as you use the system.</time></div></div><div class="activity-item"><span class="round-icon">${icon("map")}</span><div><p>Live availability is up to date.</p><time>Space to start something good.</time></div></div>`
    }</section></div>`
  );
}
function parking() {
  return (
    pageHeader(
      "Find your space",
      "A place for your next move.",
      "Live space counts update automatically as vehicles arrive and leave.",
      navButton("Parking guide", "rules", "map"),
    ) +
    note(
      "A digital permit authorizes your <strong>zone</strong>. General parking is first come, first served. Accessible spaces are reserved for verified permit holders.",
    ) +
    `<div class="cards-grid">${state.lots.map((l) => `<article class="glass record-card lot-card tilt"><div class="record-top"><div><div class="zone-tag">${esc(nice(l.zone))} zone</div><h2>${esc(l.name)}</h2></div>${badge(l.free ? "issued" : "pending", l.free ? "Spaces available" : "Full")}</div><div class="lot-count">${l.free}<small> / ${l.capacity} spaces free</small></div><div class="bar"><span style="width:${(l.free / l.capacity) * 100}%"></span></div><div class="muted" style="font-size:10px">${l.waiting} waiting · ${l.occupied} occupied · ${l.eligible ? "Your permit covers this zone" : l.zone === "visitor" ? "Approved guest pass required" : "Eligible permit required"}</div><div class="spots">${l.spots.map((sp) => `<div class="spot ${sp.occupied ? "occupied" : ""}" title="Bay ${sp.number} · ${sp.occupied ? "Occupied" : "Sensor clear"}">${icon(sp.accessible ? "accessibility" : "car")}<span>${esc(sp.number)}</span></div>`).join("")}</div><p class="source-note">Bay readings come from the simulated individual sensors. Free counts also exclude active holds and guest allocations.</p><div class="record-actions">${btn("Zone details", "lot-detail", { id: l.id }, "subtle", "map")}${isMember() && !l.free ? btn("Join waitlist", "queue-join", { lot_id: l.id }, "primary", "queue") : ""}${isGuard() ? navButton("Manage occupancy", "sensors", "bolt") : ""}</div></article>`).join("")}</div>`
  );
}
function carArt() {
  return `<svg class="car-art" viewBox="0 0 190 80" aria-hidden="true"><path class="car-body" d="M20 52 28 32l31-5 20-18h44l29 23 23 6 6 16-8 8H24Z"/><path d="m66 29 18-15h36l21 18-76-3Z" fill="#8cb49a11" stroke="#a4c1ab55"/><path d="M105 14v18M39 37l-6 9h15M158 39l13 5M57 51h77M110 38h11" fill="none" stroke="#a4c1ab55"/><circle cx="53" cy="58" r="12" fill="#0b1810" stroke="#acc8b3"/><circle cx="53" cy="58" r="6" fill="#acc8b31a"/><circle cx="149" cy="58" r="12" fill="#0b1810" stroke="#acc8b3"/><circle cx="149" cy="58" r="6" fill="#acc8b31a"/></svg>`;
}
function vehicles() {
  return (
    pageHeader(
      "Your connected garage",
      "Every journey starts here.",
      "Two vehicles. One active car. A seamless switch when you need it.",
      btn("Register vehicle", "vehicle-register", {}, "primary", "plus"),
    ) +
    note(
      "Register up to <strong>2 vehicles</strong>. Switching the active car is allowed after every car on your account has exited campus. Your issued permit follows the active vehicle.",
    ) +
    (state.vehicles.length
      ? `<div class="cards-grid">${state.vehicles.map((v) => `<article class="glass record-card tilt"><div class="record-top"><div><span class="zone-tag">${v.active ? "Your active vehicle" : "Your backup vehicle"}</span><h2 class="mono" style="font-size:26px">${esc(v.plate)}</h2><p>${esc(v.make + " " + v.model + " · " + v.color)}</p></div>${badge(v.active ? "issued" : "inactive", v.active ? "Active" : "Backup")}</div>${carArt()}<dl class="details-grid">${detail("License", badge(v.license_status))}${detail("License expiry", shortDate(v.license_expiry))}${detail("Campus status", v.inside ? "Currently inside" : "Outside campus")}${detail("Emergency access", v.emergency ? "Authorized" : "Standard vehicle")}</dl><div class="record-actions">${!v.active ? btn("Make active", "vehicle-switch", { vehicle_id: v.id }, "primary", "check") : btn("Deactivate", "vehicle-deactivate", { vehicle_id: v.id }, "subtle", "car")}${btn(v.license_status === "missing" ? "Upload license" : "Renew license", "license-submit", { vehicle_id: v.id }, "subtle", "file")}${v.document ? `<a class="btn subtle small" href="${attr(v.document)}" target="_blank" rel="noopener">${icon("eye")}View document</a>` : ""}</div></article>`).join("")}</div>`
      : empty(
          "Your garage is ready.",
          "Add your first vehicle to register your profile and apply for a digital permit.",
          btn(
            "Register your first vehicle",
            "vehicle-register",
            {},
            "primary",
            "plus",
          ),
        ))
  );
}
function permits() {
  return (
    pageHeader(
      "Your digital access",
      "One pass. More possibility.",
      "Apply, renew and keep track of your semester parking authorization.",
      btn("Apply for a permit", "permit-request", {}, "primary", "plus"),
    ) +
    note(
      "Your request stays <strong>Pending Verification</strong> until an administrator reviews the license. Approval issues your QR permit for the current semester. Review delays are flagged after 24 hours.",
    ) +
    (state.permits.length
      ? `<div class="cards-grid">${state.permits
          .slice()
          .reverse()
          .map(
            (p) =>
              `<article class="glass record-card tilt"><div class="record-top"><div><div class="zone-tag">${esc(nice(p.type))} access</div><h2>Digital parking permit</h2><p>${esc(p.plate)} · ${esc(p.owner)}</p></div>${badge(p.status)}</div>${digitalCard(p)}<dl class="details-grid" style="margin-top:20px">${detail("Submitted", fmt(p.submitted))}${detail("Expires", fmt(p.expires))}${detail("Authorized zones", esc(p.zones.join(", ") || "Awaiting approval"))}${detail("Review", p.delay_alerted ? "24-hour review overdue" : p.reason ? esc(p.reason) : p.accessible_verified ? "Accessibility verified" : "Standard review")}${p.suspended_until ? detail("Suspended until", fmt(p.suspended_until)) : ""}</dl><div class="record-actions">${p.qr ? btn("Show QR pass", "qr", { token: p.qr, title: "Your digital permit" }, "primary", "qr") : ""}${p.document ? `<a class="btn subtle" href="${attr(p.document)}" target="_blank" rel="noopener">${icon("file")}License document</a>` : ""}${p.status === "pending" ? btn("Add enrollment proof", "summer-proof", { permit_id: p.id }, "subtle", "plus") : ""}${p.summer_proof ? `<a class="btn subtle" href="${attr(p.summer_proof)}" target="_blank" rel="noopener">${icon("file")}Enrollment proof</a>` : ""}</div></article>`,
          )
          .join("")}</div>`
      : empty(
          "Your campus pass is next.",
          "Register an active vehicle and upload its license to begin your application.",
          btn("Apply for a permit", "permit-request", {}, "primary", "permit"),
        ))
  );
}
function guestCard(g, review = false) {
  return `<article class="glass record-card tilt"><div class="record-top"><div><span class="zone-tag">${esc(g.lot)}</span><h2>${esc(g.name)}</h2><p>${esc(g.purpose)}</p></div>${badge(g.status)}</div><dl class="details-grid">${detail("Vehicle", esc(g.plate + " · " + g.make + " " + g.model))}${detail("Email", esc(g.email))}${detail("Visit starts", fmt(g.from))}${detail("Visit ends", fmt(g.to))}${detail("Host", esc(g.host))}${detail("Host contact", esc(g.host_email))}${g.reason ? detail("Decision reason", esc(g.reason)) : ""}${g.entered ? detail("Arrival", fmt(g.entered)) : ""}${g.exited ? detail("Departure", fmt(g.exited)) : ""}</dl><div class="record-actions">${g.qr ? btn("Show guest QR", "qr", { token: g.qr, title: g.name + " · Guest pass" }, "primary", "qr") : ""}${review && g.status === "pending" ? btn("Review this request", "guest-review", { pass_id: g.id }, "primary", "shield") : ""}</div></article>`;
}
function guests() {
  return (
    pageHeader(
      isGuest() ? "Your campus visit" : "Bring someone along",
      isGuest() ? "Your invitation to campus." : "A warm welcome, arranged.",
      "One visit. One QR pass. Everything your guest needs to arrive.",
      btn("Request a visit", "guest-request", {}, "primary", "plus"),
    ) +
    note(
      "Visits last up to <strong>24 hours</strong>. A one-use QR pass is issued after approval. Hosts remain responsible for guest violations. Trusted faculty and staff may qualify for automatic approval after a completed visit and with no open fines.",
    ) +
    (state.guests.length
      ? `<div class="cards-grid">${state.guests
          .slice()
          .reverse()
          .map((g) => guestCard(g))
          .join("")}</div>`
      : empty(
          "Good company starts with a plan.",
          "Add your guest’s vehicle, identity reference, host contact and visit window.",
          btn("Plan a visit", "guest-request", {}, "primary", "people"),
        ))
  );
}
function guestReview() {
  const items = state.guests;
  return (
    pageHeader(
      "Considered arrivals",
      "Guest requests, together.",
      "Review visit details and verify identity before approving access.",
    ) +
    note(
      "Security approval requires the <strong>original identity reference</strong>. Host contact is shown on each request. Approved requests reserve capacity only during the visit window.",
    ) +
    (items.length
      ? `<div class="cards-grid">${items
          .slice()
          .sort((a, b) => (a.status !== "pending") - (b.status !== "pending"))
          .map((g) => guestCard(g, true))
          .join("")}</div>`
      : empty(
          "All clear for now.",
          "Guest requests from members and temporary visitors will appear here.",
        ))
  );
}
function waitlist() {
  return (
    pageHeader(
      "A fairer way to wait",
      "Your next space is in line.",
      "First come, first served. Confirm a space offer within ten minutes.",
      navButton("Find a parking zone", "parking", "map"),
    ) +
    note(
      "Join a zone’s queue when it is full and your permit is eligible. Each freed space is offered to <strong>one member at a time</strong>. Offers expire automatically, including confirmed offers that are not used before their deadline.",
    ) +
    `<div class="section-title"><h2>Your space offers</h2></div>` +
    (state.reservations.length
      ? `<div class="cards-grid">${state.reservations
          .slice()
          .reverse()
          .map((r) =>
            card(
              r.lot,
              `Bay ${r.spot} · ${r.owner}`,
              `<dl class="details-grid">${detail("Status", badge(r.status))}${detail("Deadline", fmt(r.expires))}${detail("Starts", fmt(r.start))}</dl><div class="record-actions">${r.status === "held" ? btn("Confirm my space", "reservation-confirm", { reservation_id: r.id }, "primary", "check") : ""}${["held", "confirmed"].includes(r.status) ? btn("Cancel offer", "reservation-cancel", { reservation_id: r.id }, "subtle", "close") : ""}</div>`,
              "",
              "queue",
            ),
          )
          .join("")}</div>`
      : empty(
          "Your next opportunity will appear here.",
          "Join a full zone’s waitlist. We’ll notify you when a space is available.",
        )) +
    `<div class="section-title"><h2>Your waitlists</h2></div>` +
    (state.queue.length
      ? table(
          ["Zone", "Position", "Joined", "Status", ""],
          state.queue.map((e) => [
            esc(e.lot),
            e.active ? "#" + e.position : "—",
            fmt(e.joined),
            badge(
              e.active ? "issued" : "inactive",
              e.active ? "Waiting" : "Closed",
            ),
            e.active
              ? btn(
                  "Leave queue",
                  "queue-leave",
                  { entry_id: e.id },
                  "small subtle",
                  "close",
                )
              : "",
          ]),
        )
      : empty(
          "You’re not waiting on anything.",
          "If a zone is full, you can join its queue from Live parking.",
        ))
  );
}
function table(head, rows) {
  return `<div class="table-wrap"><table><thead><tr>${head.map((x) => `<th>${esc(x)}</th>`).join("")}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}
function fines() {
  const due = state.fines
    .filter((f) => ["unpaid", "overdue"].includes(f.status))
    .reduce((n, f) => n + Number(f.amount), 0);
  return (
    pageHeader(
      "Clear balances, clear journeys",
      "Everything, settled simply.",
      "Review citations, submit an appeal and keep a record of every payment.",
    ) +
    `<div class="stats">${stat("Outstanding balance", due, "EGP", "wallet")}${stat("Citations", state.fines.length, "on your account", "file")}${stat("Appeals", state.appeals.length, "submitted", "shield")}${stat("Settled", state.fines.filter((f) => f.status === "paid").length, "paid fines", "check")}</div>` +
    note(
      "Payments use the <strong>demo gateway</strong>. Choose approve, decline or error to test outcomes. The amount comes from the server. Appeals can be submitted within 14 days. Unpaid fines become overdue after " +
        state.policy.fine_due_days +
        " days.",
    ) +
    (state.fines.length
      ? `<div class="cards-grid">${state.fines.map((f) => `<article class="glass record-card tilt"><div class="record-top"><div><div class="zone-tag">${esc(f.code)}</div><h2>${esc(f.amount)} <small class="faint" style="font-size:12px">EGP</small></h2><p>${esc(f.name)} · ${esc(f.plate)}</p></div>${badge(f.status)}</div><dl class="details-grid">${detail("Issued", fmt(f.issued))}${detail("Payment due", fmt(f.due))}${detail("Fine reference", `<span class="mono">${esc(f.id)}</span>`)}</dl><div class="record-actions">${["unpaid", "overdue"].includes(f.status) ? btn("Pay this fine", "fine-pay", { fine_id: f.id }, "primary", "wallet") + btn("Submit an appeal", "fine-appeal", { fine_id: f.id }, "subtle", "shield") : ""}${f.evidence ? `<a class="btn subtle small" href="${attr(f.evidence)}" target="_blank" rel="noopener">${icon("eye")}Evidence</a>` : ""}</div>${f.payments.length ? `<div class="section-title"><h3>Payment history</h3></div>${f.payments.map((p) => `<div class="activity-item"><div>${badge(p.status)}<p style="margin-top:6px">${esc(p.amount)} EGP · Retry ID <span class="mono">${esc(p.request_id)}</span></p></div>${p.receipt ? btn("Receipt", "receipt", { text: p.receipt }, "subtle small", "download") : ""}</div>`).join("")}` : ""}</article>`).join("")}</div>`
      : empty("A clean slate.", "You have no citations. Enjoy the journey.")) +
    `<div class="section-title"><h2>Your appeals</h2></div>` +
    (state.appeals.length
      ? table(
          ["Vehicle", "Statement", "Decision", "Reason"],
          state.appeals.map((a) => [
            esc(a.plate),
            esc(a.statement),
            badge(a.decision || "pending"),
            esc(a.reason || "Under administration review"),
          ]),
        )
      : note("Appeal decisions and any revised balances will appear here."))
  );
}
function gates() {
  return (
    pageHeader(
      "Every arrival, accounted for",
      "Your campus, in motion.",
      "Scan plates, validate QR passes and manage connected or offline gates.",
      btn("Scan a vehicle", "gate-scan", {}, "primary", "car"),
    ) +
    note(
      "Gate decisions use the existing permit, active vehicle, zone and capacity rules. <strong>Barriers close after 3 seconds.</strong> A confidence below 0.8 requests manual review. Prepare a cache while online before disconnecting.",
    ) +
    `<div class="cards-grid">${state.gates.map((g) => `<article class="glass record-card tilt"><div class="record-top"><div><div class="zone-tag">${esc(g.lot)}</div><h2>${esc(g.name)}</h2></div>${badge(g.online ? "issued" : "pending", g.online ? "Online" : "Offline")}</div><div class="gate-diagram"><div class="road"></div><div class="gate-base ${g.open ? "open" : ""}"><div class="gate-arm"></div></div><span class="gate-hint">${g.open ? "BARRIER OPEN" : "BARRIER CLOSED"}</span></div><dl class="details-grid">${detail("Barrier", badge(g.open ? "issued" : "inactive", g.open ? "Open" : "Closed"))}${detail("Cached permits", g.cache_count)}${detail("Cache expires", fmt(g.cache_expiry))}${detail("Queued events", g.pending)}${detail("Sync conflicts", g.conflicts)}</dl><div class="record-actions">${btn("Entry / QR", "gate-entry", { gate_id: g.id }, "primary", "arrow")}${btn("Record exit", "gate-exit", { gate_id: g.id }, "subtle", "logout")}${btn("Manual review", "gate-manual", { gate_id: g.id }, "subtle", "shield")}${btn("Connection tools", "gate-tools", { gate_id: g.id }, "subtle", "settings")}</div></article>`).join("")}</div>`
  );
}
function sensors() {
  return (
    pageHeader(
      "A clearer view of capacity",
      "Every space, accounted for.",
      "Update individual sensor readings or make a documented manual correction.",
    ) +
    note(
      "A free sensor reading cannot erase a gate-recorded vehicle. Use <strong>audited correction</strong> for an incorrect gate occupancy. Every correction records the old value, new value, reason, time and employee.",
    ) +
    `<div class="cards-grid">${state.lots
      .map(
        (l) =>
          `<article class="glass record-card"><div class="record-top"><div><div class="zone-tag">${esc(nice(l.zone))}</div><h2>${esc(l.name)}</h2></div>${badge(l.free ? "issued" : "pending", l.free + " free")}</div>${table(
            ["Bay", "Status", "Vehicle", "Actions"],
            l.spots.map((sp) => [
              esc(sp.number),
              badge(
                sp.occupied ? "pending" : "issued",
                sp.occupied ? "Occupied" : "Free",
              ),
              esc(sp.plate || "—"),
              `${btn("Sensor", "sensor-update", { lot_id: l.id, spot_id: sp.id }, "subtle small", "bolt")}${btn("Correct", "sensor-correct", { lot_id: l.id, spot_id: sp.id }, "subtle small", "file")}`,
            ]),
          )}</article>`,
      )
      .join("")}</div>`
  );
}
function audit() {
  return (
    pageHeader(
      "A record of every decision",
      "Nothing lost along the way.",
      "Gate decisions, corrections, violations and changes in one audit trail.",
      btn("Correct a gate record", "log-correct", {}, "subtle", "file"),
    ) +
    (state.logs.length
      ? table(
          ["When", "Event", "Vehicle", "Reason", "Reference"],
          state.logs.map((e) => [
            fmt(e.time),
            badge(
              e.event.includes("DENIED") ? "rejected" : "neutral",
              nice(e.event),
            ),
            `<span class="mono">${esc(e.plate || "—")}</span>`,
            esc(e.reason || "—"),
            `<span class="mono">${esc(e.id.slice(0, 8))}</span><small>Actor ${esc(e.actor_id.slice(0, 8))}</small>${e.gate_id ? `<small>Gate ${esc(e.gate_id.slice(0, 8))}</small>` : ""}`,
          ]),
        )
      : empty(
          "Your audit trail starts here.",
          "Actions in the system create records automatically.",
        ))
  );
}
function enforcement() {
  return (
    pageHeader(
      "Fair rules. Clear records.",
      "A considered campus.",
      "Check zone authorization and record a citation with photographic evidence.",
      btn("Check a permit", "permit-check", {}, "subtle", "search") +
        btn("Log a violation", "violation-log", {}, "primary", "plus"),
    ) +
    note(
      "Citations use the <strong>published fixed fine</strong>. An image is required. Unregistered plates notify security. Three non-cancelled fines suspend an issued permit for 14 days. Five cancel it.",
    ) +
    `<div class="section-title"><h2>Published violations</h2></div><div class="cards-grid three">${state.rules.map((r) => card(r.amount + " EGP", r.name, `<span class="badge neutral mono">${esc(r.code)}</span>`, "", "shield")).join("")}</div><div class="section-title"><h2>Recorded citations</h2></div>` +
    (state.violations.length
      ? table(
          ["When", "Plate", "Rule", "Zone", "Owner", "Evidence"],
          state.violations.map((v) => [
            fmt(v.time),
            `<span class="mono">${esc(v.plate)}</span>`,
            esc(v.code),
            esc(v.lot),
            esc(v.owner),
            `<a class="btn small subtle" target="_blank" rel="noopener" href="${attr(v.evidence)}">${icon("eye")}View photo</a>`,
          ]),
        )
      : empty(
          "No citations recorded.",
          "Add the plate, parking zone, published violation and a PNG or JPEG photo.",
          btn("Record a citation", "violation-log", {}, "primary", "shield"),
        ))
  );
}
function reviewPermitCard(p) {
  return card(
    p.plate,
    p.owner,
    `<dl class="details-grid">${detail("Type", esc(nice(p.type)))}${detail("Submitted", fmt(p.submitted))}${detail("Expiry", fmt(p.expires))}${detail("Reason", esc(p.reason || "—"))}${p.suspended_until ? detail("Suspended until", fmt(p.suspended_until)) : ""}${detail("24-hour review", p.delay_alerted ? "Overdue · admin notified" : "Within review workflow")}</dl><div class="record-actions">${p.status === "pending" ? btn("Review application", "permit-review", { permit_id: p.id }, "primary", "shield") : ""}${["issued", "suspended"].includes(p.status) ? btn("Assign zones", "permit-zones", { permit_id: p.id }, "subtle", "map") + btn("Suspend", "permit-suspend", { permit_id: p.id }, "subtle", "clock") + btn("Cancel permit", "permit-cancel", { permit_id: p.id }, "danger", "close") : ""}${p.document ? `<a class="btn subtle" href="${attr(p.document)}" target="_blank" rel="noopener">${icon("eye")}License evidence</a>` : ""}${p.summer_proof ? `<a class="btn subtle" href="${attr(p.summer_proof)}" target="_blank" rel="noopener">${icon("file")}Enrollment proof</a>` : ""}${p.qr ? btn("QR", "qr", { token: p.qr, title: p.plate + " · Campus permit" }, "subtle", "qr") : ""}</div>`,
    badge(p.status),
    "permit",
  );
}
function reviews() {
  return (
    pageHeader(
      "Thoughtful decisions",
      "Ready for your review.",
      "Review documents, verify accessibility and manage the permit lifecycle.",
    ) +
    note(
      "Approving a pending permit validates its license and current term. <strong>Accessible authorization must be explicitly verified.</strong> Rejection needs a reason and sends the decision to the member.",
    ) +
    `<div class="section-title"><h2>Permit applications & authorizations</h2><span class="badge">${state.permits.filter((p) => p.status === "pending").length} pending</span></div>` +
    (state.permits.length
      ? `<div class="cards-grid">${state.permits
          .slice()
          .sort((a, b) => (a.status !== "pending") - (b.status !== "pending"))
          .map(reviewPermitCard)
          .join("")}</div>`
      : empty(
          "No permit applications yet.",
          "Members apply from Digital permits. Their evidence and status appear here.",
        )) +
    `<div class="section-title"><h2>Vehicle license reviews</h2></div>` +
    (state.vehicles.filter((v) => v.document).length
      ? table(
          ["Vehicle", "Owner", "Status", "Expiry", "Document", ""],
          state.vehicles
            .filter((v) => v.document)
            .map((v) => [
              esc(v.plate),
              esc(v.owner),
              badge(v.license_status),
              fmt(v.license_expiry),
              `<a href="${attr(v.document)}" target="_blank" rel="noopener">View license ${icon("arrow")}</a>`,
              v.license_status === "pending"
                ? btn(
                    "Review license",
                    "license-review",
                    { vehicle_id: v.id },
                    "small primary",
                    "shield",
                  )
                : "—",
            ]),
        )
      : note("Uploaded vehicle licenses will appear here."))
  );
}
function administration() {
  return (
    pageHeader(
      "Campus operations",
      "The details make the difference.",
      "Manage violation rules, appeals, emergency access and time-based demonstrations.",
      btn("Advance demo time", "clock-advance", {}, "subtle", "clock"),
    ) +
    `<div class="section-title"><h2>Appeal review</h2></div>` +
    (state.appeals.length
      ? table(
          ["Vehicle", "Balance", "Member statement", "Decision", ""],
          state.appeals.map((a) => [
            esc(a.plate),
            esc(a.amount) + " EGP",
            esc(a.statement),
            badge(a.decision || "pending"),
            !a.decision
              ? btn(
                  "Review",
                  "appeal-review",
                  { appeal_id: a.id },
                  "primary small",
                  "shield",
                )
              : esc(a.reason),
          ]),
        )
      : empty(
          "No appeals waiting.",
          "Member appeals arrive here for a documented reject, cancel or reduce decision.",
        )) +
    `<div class="section-title"><h2>Published fine rules</h2>${btn("Add violation type", "rule-add", {}, "subtle", "plus")}</div>` +
    table(
      ["Code", "Violation", "Amount", ""],
      state.rules.map((r) => [
        esc(r.code),
        esc(r.name),
        esc(r.amount) + " EGP",
        btn(
          "Change amount",
          "rule-amount",
          { code: r.code },
          "small subtle",
          "settings",
        ),
      ]),
    ) +
    `<div class="section-title"><h2>Parking zone configuration</h2>${btn("Configure a zone", "lot-add", {}, "subtle", "plus")}</div>` +
    table(
      ["Zone", "Eligibility", "Capacity", "Available"],
      state.lots.map((l) => [
        esc(l.name),
        esc(nice(l.zone)),
        l.capacity,
        l.free,
      ]),
    ) +
    `<div class="section-title"><h2>Vehicle registry</h2></div>` +
    (state.vehicles.length
      ? table(
          ["Plate", "Owner", "Vehicle", "Status", "Emergency access"],
          state.vehicles.map((v) => [
            esc(v.plate),
            esc(v.owner),
            esc(v.make + " " + v.model),
            badge(
              v.active ? "issued" : "inactive",
              v.active ? "Active" : "Backup",
            ),
            v.emergency
              ? badge("issued", "Authorized")
              : btn(
                  "Authorize emergency",
                  "vehicle-emergency",
                  { vehicle_id: v.id },
                  "subtle small",
                  "bolt",
                ),
          ]),
        )
      : note(
          "Registered vehicles appear here, including new SSO member registrations.",
        )) +
    `<div class="section-title"><h2>Campus accounts</h2></div>` +
    table(
      ["Name", "University ID", "Email", "Role"],
      state.users.map((u) => [
        esc(u.name),
        esc(u.university_id),
        esc(u.email),
        esc(
          {
            UniversityMember: "Member",
            AdministrationSystem: "Administration",
            SecurityGuard: "Security",
            EnforcementOfficer: "Enforcement",
            GuestUser: "Guest",
          }[u.role],
        ),
      ]),
    ) +
    `<div class="inline-notice">Demo clock · ${fmt(state.now)} · Current semester ends ${fmt(state.semester_end)}. Advancing time applies expiry, review reminders, queue timeouts and overdue rules immediately.</div>`
  );
}
function reports() {
  return (
    pageHeader(
      "Understand your campus",
      "From movement to meaning.",
      "Generate dated utilization, peak-demand and access reports.",
      btn("Generate a report", "report-generate", {}, "primary", "chart"),
    ) +
    `<div class="stats">${state.lots.map((l) => stat(l.name, l.capacity - l.free, "of " + l.capacity + " committed", "chart")).join("")}</div><section class="glass panel"><div class="panel-header"><div><h2>A better picture of your campus.</h2><p>Reports draw on the actual operation history.</p></div>${icon("chart")}</div><div class="rule-grid"><div class="rule-card"><span class="round-icon">${icon("map")}</span><h3>Zone utilization</h3><p>Current available capacity and the highest observed committed capacity within your chosen time window.</p></div><div class="rule-card"><span class="round-icon">${icon("queue")}</span><h3>Peak demand</h3><p>Recorded demand includes committed spaces and the waitlist to support capacity planning.</p></div><div class="rule-card"><span class="round-icon">${icon("file")}</span><h3>Dated audit trail</h3><p>Entry decisions, corrections and other audit events are selected by their recorded timestamp.</p></div></div>${btn("Choose dates & generate", "report-generate", {}, "primary", "arrow")}</section>`
  );
}
function notifications() {
  let items = state.notifications;
  return (
    pageHeader(
      "You’re in the loop",
      "Every update, in one place.",
      "Application decisions, arrivals, queue offers and demo email deliveries.",
      btn("Refresh inbox", "refresh", {}, "subtle", "refresh"),
    ) +
    (items.length
      ? `<section class="glass">${items.map((n) => `<article class="notification-card"><span class="round-icon">${icon(n.channel === "email" ? "mail" : "bell")}</span><div>${badge(n.channel === "email" ? "blue" : "issued", n.channel === "email" ? "Demo email" : "In-app update")}<h3>${esc(n.message)}</h3><small>${fmt(n.time)}${n.to ? " · " + esc(n.to) : ""}</small>${n.qr ? `<div class="record-actions">${btn("Open attached QR", "qr", { token: n.qr, title: "Your attached campus pass" }, "small subtle", "qr")}</div>` : ""}</div></article>`).join("")}</section>`
      : empty(
          "A quiet moment.",
          "Your notifications will appear here when you register vehicles, request permits, receive offers or settle a fine.",
        )) +
    (isAdmin() && state.mail.length
      ? `<div class="section-title"><h2>Campus demo email outbox</h2></div>` +
        table(
          ["When", "To", "Message"],
          state.mail.map((n) => [fmt(n.time), esc(n.to), esc(n.message)]),
        )
      : "")
  );
}
function rules() {
  const p = state.policy;
  const items = [
    [
      "car",
      "Two cars. One active.",
      "Register a maximum of two vehicles. Activate one for gate access. Exit campus before switching your active car.",
    ],
    [
      "permit",
      "Your semester pass.",
      "Upload a PDF, PNG or JPEG license up to 5 MB. Review is due within 24 hours. A permit authorizes its zone and expires at the semester boundary.",
    ],
    [
      "map",
      "The right space, fairly.",
      "General parking is allocated first come, first served. A permit does not guarantee a permanent bay. Full zones stop normal entry.",
    ],
    [
      "accessibility",
      "Space for everyone.",
      "Accessible spaces are excluded from general availability. An administrator must verify accessibility authorization before issuing that permit.",
    ],
    [
      "people",
      "A thoughtful welcome.",
      "Provide guest identity, plate, car details, purpose and visit times. Visits are at most 24 hours. Approved passes are one-use and hosts remain liable.",
    ],
    [
      "queue",
      "A little patience, fairly shared.",
      "Join a full eligible zone. Space offers go to the first waiting member, one at a time. Confirm within ten minutes and arrive before the hold expires.",
    ],
    [
      "shield",
      "Clear rules, considered decisions.",
      "Citations require photographic evidence and a published fixed fine. Appeal within 14 days. Three fines suspend for 14 days. Five cancel a permit.",
    ],
    [
      "wallet",
      "Simple, traceable payments.",
      "The balance is set on the server. Approve, decline and error are demo gateway outcomes. Reuse a retry ID to avoid a duplicate successful charge.",
    ],
    [
      "clock",
      "Time matters.",
      "Unpaid fines become overdue after " +
        p.fine_due_days +
        " days. The overdue suspension is " +
        p.overdue_suspension_days +
        " days. Administration can advance demo time to verify deadlines.",
    ],
    [
      "gate",
      "Connected, even when offline.",
      "Prepare an online permit cache, valid for " +
        p.offline_cache_minutes +
        " minutes. Cached authorization is limited by permit expiry and capacity. Reconnect with the same operator to synchronize.",
    ],
    [
      "file",
      "Corrections with context.",
      "Authorized staff can correct occupancy and historical gate plate readings. Every amendment keeps old and new values, reason, timestamp and employee.",
    ],
    [
      "shield",
      "Simulated campus services.",
      "University SSO, cameras, sensors, barriers, payments and email are local demonstration adapters. Their real business outcomes remain visible in the application.",
    ],
  ];
  return (
    pageHeader(
      "A little clarity, a better journey",
      "Know before you go.",
      "The rules that keep your campus moving, taken from the project documentation.",
    ) +
    `<div class="rule-grid">${items.map(([sym, title, text]) => `<article class="glass rule-card tilt"><span class="round-icon">${icon(sym)}</span><h3>${esc(title)}</h3><p>${esc(text)}</p></article>`).join("")}</div>`
  );
}
function profile() {
  return (
    pageHeader(
      "Make yourself at home",
      "Your corner of campus.",
      "Your account details and the little things that make it yours.",
    ) +
    `<div class="profile-grid"><section class="glass panel"><div class="profile-identity"><div class="avatar">${esc(initials(state.user.name))}</div><div><h2>${esc(state.user.name)}</h2><p>${roleName()} · ${esc(state.user.university_id)}</p></div></div><dl class="details-grid">${detail("Email address", esc(state.user.email))}${detail("University identity", esc(state.user.university_id))}${detail("Profile reference", `<span class="mono">${esc(state.user.id)}</span>`)}</dl><div class="record-actions">${btn("Edit profile", "profile-edit", {}, "primary", "settings")}${btn("Sign out", "logout", {}, "subtle", "logout")}</div></section><section class="glass panel"><div class="panel-header"><h2>Just your kind of space.</h2>${icon("spark")}</div><div class="toggle-row"><div>Living interface<small>Pointer tilt, magnetic buttons and synchronized light.</small></div><button class="switch" role="switch" aria-label="Living interface motion" aria-checked="${window.campusEffects?.enabled() ? "true" : "false"}" data-action="toggle-motion"></button></div><div class="toggle-row"><div>Keyboard shortcuts<small>Press Ctrl K to jump to a workspace. Escape closes a dialog.</small></div><kbd>Ctrl K</kbd></div><p class="source-note">Your system’s reduced-motion preference is respected. All operations work with a keyboard and on touch screens.</p></section></div>`
  );
}
const scenarios = [
  {
    id: "registration",
    title: "Your first vehicle",
    code: "AT-01 / 02 / 15 / 16",
    page: "vehicles",
    roles: "New member → Admin",
    steps: [
      "Sign in with university ID 20255078 and password Campus-demo-2026.",
      "Try submitting an empty plate. Verify the form keeps your other details.",
      "Enter Sara Ahmed Ali, Toyota, Corolla, White and plate أ ب ج 1234.",
      "Complete registration. The dashboard opens and the car appears in Vehicles.",
      "Sign in as admin in another browser context and inspect the campus account and vehicle registry.",
    ],
  },
  {
    id: "permit",
    title: "A semester of access",
    code: "AT-03 / 04 / 05",
    page: "permits",
    roles: "Member → Admin → Member",
    steps: [
      "Register an active vehicle. Apply for a permit with a PDF or image license and a future expiry.",
      "Try no attachment and an invalid file. A new request without a reusable license must be blocked.",
      "The valid application displays Pending Verification and the 24-hour message.",
      "Sign in as admin. Open Permit & license review and approve the application.",
      "Return to the member’s permits and inbox. Verify Issued status, QR pass and expiry.",
      "For a rejection path, use student2, submit another application and reject it with reason Unclear document.",
    ],
  },
  {
    id: "capacity",
    title: "Live spaces, real changes",
    code: "AT-06 / 07 / 08 / 09 / 10",
    page: "parking",
    roles: "Member → Security",
    steps: [
      "Prepare an issued permit and active vehicle. Keep the member’s Live parking page open.",
      "In another browser context sign in as guard. Record entry at the matching zone.",
      "The available count falls automatically. The barrier opens then closes after 3 seconds.",
      "Record exit and watch the count increase. Try the same exit again.",
      "Fill the zone using individual sensors. A normal extra entry is denied and the count stays at zero.",
      "Try an unknown plate or expired permit and check the denial and audit trail.",
    ],
  },
  {
    id: "guests",
    title: "A guest, warmly welcomed",
    code: "AT-11 / 12",
    page: "guests",
    roles: "Host / Guest → Admin / Security",
    steps: [
      "Request a visit with a name, email, ID reference, plate, make, model, color, purpose and a visitor zone.",
      "Choose a start and end no more than 24 hours apart. Missing identity must be blocked.",
      "As admin approve the request, or as guard provide the exact original ID reference.",
      "Verify the guest and host receive a demo email with the one-use QR.",
      "During the visit window, use the correct guest plate and QR at the Visitor Court gate.",
      "A repeated entry is denied. Record exit and verify the same pass cannot be reused.",
      "Reject a separate request with a reason. No QR or capacity allocation should be issued.",
    ],
  },
  {
    id: "backup",
    title: "Switch your ride",
    code: "AT-17 / 18 / 19",
    page: "vehicles",
    roles: "Member → Security",
    steps: [
      "Register a first car and apply for an issued permit.",
      "Register a second car. It should appear as Backup while the first stays Active.",
      "Try adding a third. The domain must reject it without changing the vehicle list.",
      "Make the second car active. The first becomes inactive automatically.",
      "At the gate, verify only the active car is eligible for the permit.",
      "Try switching while the active car is inside campus. The switch must be blocked until exit.",
    ],
  },
  {
    id: "fines",
    title: "From citation to resolution",
    code: "AT-13 / 14 / 20 / 21",
    page: "fines",
    roles: "Officer → Member → Admin",
    steps: [
      "As officer record a known plate, matching lot, published violation and PNG or JPEG evidence.",
      "Try omitting evidence or the violation. No citation should be saved.",
      "As the owner inspect the unpaid fine and emailed citation. The amount is fixed by the server.",
      "Try the decline and error demo outcomes. No successful receipt should appear.",
      "Choose approve and a retry ID. Verify Paid status, receipt and demo email. Repeat the retry to check idempotence.",
      "On another unpaid citation submit an appeal within 14 days. As admin reject, cancel or reduce with a reason.",
    ],
  },
  {
    id: "queue",
    title: "One space, one fair offer",
    code: "AT-22 / 23",
    page: "waitlist",
    roles: "Two members → Security",
    steps: [
      "Give student and student2 issued permits for Student Court.",
      "As guard fill both Student Court bays using occupancy sensors.",
      "Each member joins the full zone’s waitlist. Verify positions 1 and 2.",
      "As guard free one bay. Only the first member receives a held offer.",
      "Confirm within ten minutes, or advance demo time as admin to see the next member receive an offer.",
      "Inspect cancellation, timeout, eligibility and entry before the hold deadline.",
    ],
  },
  {
    id: "offline",
    title: "Beyond a connection",
    code: "Integration / offline rules",
    page: "gates",
    roles: "Security → Admin",
    steps: [
      "Prepare an offline cache at an online gate with an eligible issued permit.",
      "Disconnect the gate. Try cached entry, duplicate entry and exit.",
      "Observe queued events and finite cached capacity.",
      "Reconnect and sync with the same security operator. Verify events replay once.",
      "Advance time beyond the cache expiry and try another cached entry. It must be denied.",
      "Inspect reconciliation conflicts and audit records after a conflicting replay.",
    ],
  },
  {
    id: "time",
    title: "Every deadline, demonstrated",
    code: "Term / expiry / audit rules",
    page: "admin",
    roles: "Admin → Member / Security",
    steps: [
      "Use Administration → Advance demo time to move only the application clock.",
      "Advance beyond 24 hours after pending requests and inspect delay alerts.",
      "Advance beyond a reservation deadline, guest window or semester boundary.",
      "Create an unpaid fine and advance beyond its due date. Inspect overdue status and suspension.",
      "In Occupancy & sensors make an audited correction with a reason.",
      "Correct a historical gate plate and inspect both the amendment event and original updated record.",
      "Generate a dated report and download the utilization, observed demand and access trail.",
    ],
  },
];
async function loadTests() {
  try {
    const [r, plans] = await Promise.all([
      api("tests"),
      fetch("/parknova/acceptance-plans.json").then((r) => r.json()),
    ]);
    testItems = r.tests;
    acceptancePlans = plans.plans;
    if (!testJob && r.latest) {
      testJob = await api("tests/run/" + r.latest.id);
      if (testJob.status === "running") {
        clearInterval(testTimer);
        testTimer = setInterval(pollTests, 1200);
      }
    }
    if (page === "tests") renderPage();
  } catch (e) {
    toast(e.message, true);
  }
}
function testsView() {
  const filtered = testItems.filter(
    (t) =>
      (testFilter === "all" || t.group === testFilter) &&
      (t.title + " " + t.code + " " + t.module)
        .toLowerCase()
        .includes(testQuery.toLowerCase()),
  );
  const events = testJob?.events || [],
    byId = {};
  for (const e of events) {
    if (byId[e.id]?.status === "failed" && e.status === "passed") continue;
    byId[e.id] = e;
  }
  const done = Object.values(byId).filter((e) => e.status !== "running").length,
    passed = Object.values(byId).filter((e) => e.status === "passed").length,
    failed = Object.values(byId).filter((e) =>
      ["failed", "error"].includes(e.status),
    ).length;
  const running = testJob?.status === "running";
  return (
    pageHeader(
      "Built to be verified",
      "Confidence, case by case.",
      `${testItems.length || "…"} original Python checks. Real execution. Clear outcomes.`,
      isAdmin()
        ? btn("Run all original tests", "tests-run-all", {}, "primary", "play")
        : badge("neutral", "Admin runs automated checks"),
    ) +
    note(
      "The original backend suite currently contains <strong>" +
        (testItems.length || 138) +
        " tests</strong>. Run one case, a level or the full suite. These execute against isolated test campuses. Use the guided journeys below to reproduce the same operations in the actual website. A passing backend suite alone does not prove browser coverage.",
    ) +
    `<div class="test-layout"><div><div class="filters">${[
      ["all", "All checks"],
      ["unit", "Unit"],
      ["integration", "Integration"],
      ["system", "System"],
      ["acceptance", "Acceptance"],
    ]
      .map(
        ([id, title]) =>
          `<button class="chip ${testFilter === id ? "active" : ""}" data-test-filter="${id}">${title} <span class="faint">${id === "all" ? testItems.length : testItems.filter((t) => t.group === id).length}</span></button>`,
      )
      .join(
        "",
      )}<div class="search-input"><input class="search" id="test-search" aria-label="Search tests" placeholder="Find a test, e.g. guest, AT-01…" value="${attr(testQuery)}"></div></div><div class="test-toolbar"><span class="faint" style="font-size:10px">${filtered.length} checks in this view</span>${isAdmin() ? btn(running ? "Tests are running…" : "Run this selection", "tests-run-filter", {}, "subtle small", "play") : ""}</div><div class="test-list">${
      filtered.length
        ? filtered
            .map((t) => {
              const e = byId[t.id];
              return `<div class="test-row"><span class="test-code">${esc(t.code)}</span><div class="test-name">${esc(t.title)}<small>${esc(nice(t.group))} · ${esc(t.module)}</small></div><div class="test-row-actions">${e ? badge(e.status, e.status === "running" ? "Running" : nice(e.status)) : ""}<button class="icon-button" data-action="test-detail" data-payload="${attr(JSON.stringify({ id: t.id }))}" title="View test details" aria-label="Details for ${attr(t.code)}">${icon("code")}</button>${isAdmin() ? `<button class="icon-button" data-action="test-run" data-payload="${attr(JSON.stringify({ id: t.id }))}" title="Run this case" aria-label="Run ${attr(t.code)}" ${running ? "disabled" : ""}>${icon("play")}</button>` : ""}</div></div>`;
            })
            .join("")
        : empty("No matching checks.", "Choose another level or search term.")
    }</div></div><aside class="test-side"><div class="glass panel"><div class="panel-header"><h2>${running ? "Verification in motion." : testJob ? "Your latest run." : "Ready when you are."}</h2>${icon("test")}</div><div class="test-progress" style="--progress:${testJob ? done / testJob.total : 0}"><svg viewBox="0 0 140 140"><circle cx="70" cy="70" r="60"/><circle class="progress-ring" cx="70" cy="70" r="60"/></svg><div class="test-progress-label">${testJob ? Math.round((done / testJob.total) * 100) : 0}%<small>${testJob ? done + " of " + testJob.total : "No tests run yet"}</small></div></div><div class="test-summary"><div><strong>${passed}</strong><small>Passed</small></div><div><strong>${failed}</strong><small>Failed / errors</small></div></div><p class="test-empty">${running ? '<span class="running-dot"></span>Running real Python tests. You can keep exploring the website.' : testJob ? `${nice(testJob.status)} · ${testJob.duration || "…"} seconds` : "Your results appear here as each test completes."}</p>${testJob?.message ? `<p class="source-note">${esc(testJob.message)}</p>` : ""}${testJob && ["passed", "failed"].includes(testJob.status) ? `<a class="btn subtle" href="/api/tests/run/${testJob.id}/result.txt">${icon("download")}Download result file</a><a class="btn subtle" href="/api/tests/run/${testJob.id}/junit.xml">${icon("code")}JUnit XML</a>` : ""}</div></aside></div><div class="section-title"><div><div class="eyebrow">Walk it through</div><h2>The same journeys. In your browser.</h2></div></div><div class="scenario-grid">${scenarios.map((s) => `<button class="glass scenario tilt" data-action="scenario" data-payload="${attr(JSON.stringify({ id: s.id }))}"><span class="badge neutral">${esc(s.code)}</span><h3>${esc(s.title)}</h3><p>${esc(s.roles)}</p><p style="margin-top:12px;color:var(--green)">Open guided journey →</p></button>`).join("")}</div>`
  );
}
function field(f) {
  const id = "field-" + f.name,
    req = f.optional ? "" : "required",
    full = f.full ? " full" : "";
  const value = f.value ?? "",
    label = f.label || nice(f.name);
  if (f.type === "checkbox")
    return `<div class="field checkbox${full}"><input type="checkbox" id="${id}" name="${attr(f.name)}" ${value ? "checked" : ""}><label for="${id}">${esc(label)}${f.help ? `<small>${esc(f.help)}</small>` : ""}</label></div>`;
  let input;
  if (f.options) {
    input = `<select id="${id}" name="${attr(f.name)}" ${req} ${f.multiple ? 'multiple size="4"' : ""}>${!f.noBlank && !f.multiple ? '<option value="">Choose ' + esc(label.toLowerCase()) + "…</option>" : ""}${f.options
      .map((o) => {
        const [v, t] = Array.isArray(o) ? o : [o, nice(o)];
        return `<option value="${attr(v)}" ${(f.multiple ? Array.isArray(value) && value.includes(v) : String(v) === String(value)) ? "selected" : ""}>${esc(t)}</option>`;
      })
      .join("")}</select>`;
  } else if (f.type === "textarea")
    input = `<textarea id="${id}" name="${attr(f.name)}" placeholder="${attr(f.placeholder || "")}" ${req}>${esc(value)}</textarea>`;
  else
    input = `<input id="${id}" name="${attr(f.name)}" type="${attr(f.type || "text")}" ${f.type === "file" ? `accept="${attr(f.accept || ".pdf,.png,.jpg,.jpeg")}"` : `value="${attr(value)}" placeholder="${attr(f.placeholder || "")}"`} ${req} ${f.min !== undefined ? `min="${attr(f.min)}"` : ""} ${f.max !== undefined ? `max="${attr(f.max)}"` : ""} ${f.step ? `step="${attr(f.step)}"` : ""} ${f.readonly ? "readonly" : ""}>`;
  return `<div class="field${full}"><label for="${id}">${esc(label)}${f.optional ? ' <span class="faint">(optional)</span>' : ""}</label>${input}${f.help ? `<small>${esc(f.help)}</small>` : ""}</div>`;
}
function vehicleFields() {
  return [
    {
      name: "plate",
      label: "License plate",
      placeholder: "e.g. ABC123 or أ ب ج 1234",
    },
    { name: "make", label: "Vehicle brand", placeholder: "e.g. Toyota" },
    { name: "model", label: "Vehicle model", placeholder: "e.g. Corolla" },
    { name: "color", label: "Vehicle color", placeholder: "e.g. White" },
  ]
    .map(field)
    .join("");
}
function modal(title, description, content) {
  const el = $("#modal");
  el.innerHTML = `<div class="modal-head"><div><h2 id="modal-title">${esc(title)}</h2><p>${esc(description)}</p></div><button class="icon-button" data-action="close-modal" aria-label="Close dialog">${icon("close")}</button></div><div class="modal-body">${content}</div>`;
  if (!el.open) el.showModal();
  window.campusEffects?.refresh();
}
function formDialog(
  title,
  description,
  fields,
  action,
  extra = {},
  submit = "Save changes",
) {
  modal(
    title,
    description,
    `<form id="action-form"><div class="form-grid">${fields.map(field).join("")}</div><div class="form-error" role="alert"></div><div class="modal-footer"><button type="button" class="btn subtle" data-action="close-modal">Cancel</button><button type="submit" class="btn primary">${esc(submit)}${icon("arrow")}</button></div></form>`,
  );
  $("#action-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget,
      button = $("button[type=submit]", form),
      err = $(".form-error", form);
    err.textContent = "";
    busy = true;
    button.disabled = true;
    button.textContent = "Saving…";
    try {
      const data = { ...extra };
      for (const f of fields) {
        const el = form.elements[f.name];
        if (!el) continue;
        if (f.type === "file") {
          const file = el.files[0];
          if (file) {
            if (file.size > 5 * 1024 * 1024)
              throw new Error("The file must be at most 5 MB.");
            const bytes = new Uint8Array(await file.arrayBuffer());
            let binary = "";
            for (let i = 0; i < bytes.length; i += 16384)
              binary += String.fromCharCode(...bytes.subarray(i, i + 16384));
            const upload = await api("upload", {
              name: file.name,
              content: btoa(binary),
            });
            data[f.name === "file" ? "upload_id" : f.name] = upload.upload_id;
          }
        } else if (f.type === "checkbox") data[f.name] = el.checked;
        else if (f.type === "datetime-local") {
          if (el.value) data[f.name] = new Date(el.value + "Z").toISOString();
        } else if (f.boolean) data[f.name] = el.value === "true";
        else if (f.multiple)
          data[f.name] = Array.from(el.selectedOptions, (o) => o.value);
        else data[f.name] = el.value;
      }
      const result = await api("action", { action, data });
      $("#modal").close();
      await refresh(false);
      renderPage();
      toast(
        result.message || "Saved successfully.",
        result.granted === false || result.status === "failed",
      );
      if (result.receipt)
        showText("Your payment receipt", result.receipt, "payment-receipt.txt");
      if (result.report)
        showText(
          "Your campus report",
          result.report,
          "campus-operations-report.txt",
        );
    } catch (error) {
      err.textContent = error.message;
    } finally {
      busy = false;
      button.disabled = false;
      button.innerHTML = esc(submit) + icon("arrow");
    }
  });
}
const selectVehicles = () =>
  state.vehicles.map((v) => [
    v.id,
    `${v.plate} · ${v.owner} · ${v.active ? "Active" : "Backup"}`,
  ]);
const selectLots = (visitor = false) =>
  state.lots
    .filter((l) => !visitor || l.zone === "visitor")
    .map((l) => [l.id, `${l.name} · ${l.free}/${l.capacity} free`]);
const selectGates = () =>
  state.gates.map((g) => [
    g.id,
    `${g.name} · ${g.online ? "Online" : "Offline"}`,
  ]);
const tomorrow = () => new Date(now().getTime() + 86400000);
const expiryField = () => ({
  name: "expires_at",
  label: "License expiry · UTC",
  type: "datetime-local",
  value: inputDate(new Date(now().getTime() + 365 * 86400000)),
  help: "All form date/time fields use UTC. Displayed records use Cairo time.",
});
const reasonField = (optional = false) => ({
  name: "reason",
  label: "Decision / audit reason",
  type: "textarea",
  placeholder: "e.g. License and expiry verified",
  full: true,
  optional,
});
function showText(title, text, filename) {
  modal(
    title,
    "Your record, ready to keep.",
    `<pre class="report-output">${esc(text)}</pre><div class="modal-footer">${btn("Download file", "download-text", { text, filename }, "primary", "download")}</div>`,
  );
}
function downloadText(text, filename) {
  const url = URL.createObjectURL(
    new Blob([text], { type: "text/plain;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function quickCommand(action, data) {
  if (busy) return;
  busy = true;
  try {
    const r = await api("action", { action, data });
    await refresh(false);
    renderPage();
    toast(r.message || "Saved successfully.", r.granted === false);
    return r;
  } catch (e) {
    toast(e.message, true);
  } finally {
    busy = false;
  }
}
function confirmation(title, description, action, data) {
  modal(
    title,
    description,
    `<div class="modal-footer"><button class="btn subtle" data-action="close-modal">Go back</button>${btn("Confirm", "confirm-command", { action, data }, "primary", "check")}</div>`,
  );
}
async function runTests(ids) {
  try {
    testJob = await api("tests/run", { ids });
    testJob.events = [];
    localStorage.setItem("campus-last-test", testJob.id);
    if (page === "tests") renderPage();
    toast("Verification started. Results update as each check finishes.");
    clearInterval(testTimer);
    testTimer = setInterval(pollTests, 1200);
  } catch (e) {
    toast(e.message, true);
  }
}
async function pollTests() {
  if (!testJob) return;
  const requestedId = testJob.id;
  if (testPollBusy === requestedId) return;
  testPollBusy = requestedId;
  try {
    const update = await api("tests/run/" + requestedId);
    // An in-flight poll from an earlier run must not replace or stop a new run.
    if (testJob?.id !== requestedId) return;
    testJob = update;
    if (page === "tests" && !$("#modal").open && !$("#test-search:focus")) {
      const y = scrollY;
      renderPage();
      window.scrollTo(0, y);
    }
    if (testJob.status !== "running") {
      clearInterval(testTimer);
      toast(
        "Test run " +
          testJob.status +
          ". " +
          testJob.tests +
          " checks completed.",
        testJob.status !== "passed",
      );
    }
  } catch (e) {
    if (testJob?.id !== requestedId) return;
    if (e.status === 400 || e.status === 401) {
      clearInterval(testTimer);
      toast(e.message, true);
    } else {
      const message = $(".test-side .test-empty");
      if (message)
        message.textContent =
          "Reconnecting to the test runner. Progress will resume automatically.";
    }
  } finally {
    if (testPollBusy === requestedId) testPollBusy = null;
  }
}
async function action(name, d = {}) {
  switch (name) {
    case "toggle-nav":
      $(".shell")?.classList.toggle("nav-open");
      break;
    case "palette":
      openPalette();
      break;
    case "close-modal":
      $("#modal").close();
      break;
    case "password": {
      const p = $("#login-password");
      p.type = p.type === "password" ? "text" : "password";
      break;
    }
    case "login-member":
      login();
      break;
    case "login-guest":
      login(true);
      break;
    case "new-member":
      $("#login-user").value = "20255078";
      $("#login-password").value = "Campus-demo-2026";
      toast("Sign in, then complete your profile and first vehicle.");
      $("#login-user").focus();
      break;
    case "logout":
      await api("logout", {});
      testItems = [];
      testJob = null;
      clearInterval(testTimer);
      login();
      break;
    case "refresh":
      await refresh(false);
      renderPage();
      toast("You’re up to date.");
      break;
    case "toggle-motion":
      window.campusEffects.setMotion(!window.campusEffects.enabled());
      renderPage();
      break;
    case "download-text":
      downloadText(d.text, d.filename);
      break;
    case "receipt":
      showText("Your payment receipt", d.text, "payment-receipt.txt");
      break;
    case "confirm-command": {
      $("#modal").close();
      await quickCommand(d.action, d.data);
      break;
    }
    case "vehicle-register":
      formDialog(
        "Meet your next ride.",
        "Register your first or backup vehicle. A maximum of two vehicles is allowed.",
        [
          {
            name: "plate",
            label: "License plate",
            placeholder: "e.g. ABC123 or أ ب ج 1234",
          },
          { name: "make", label: "Vehicle brand", placeholder: "e.g. Toyota" },
          {
            name: "model",
            label: "Vehicle model",
            placeholder: "e.g. Corolla",
          },
          { name: "color", label: "Vehicle color", placeholder: "e.g. White" },
        ],
        "vehicle.register",
        {},
        "Register vehicle",
      );
      break;
    case "vehicle-switch":
      confirmation(
        "Switch your active car?",
        "Your current car must be outside campus. Only one vehicle will stay active.",
        "vehicle.switch",
        d,
      );
      break;
    case "vehicle-deactivate":
      confirmation(
        "Deactivate this car?",
        "The vehicle must be outside campus. It will no longer be eligible for normal gate entry.",
        "vehicle.deactivate",
        d,
      );
      break;
    case "license-submit":
      formDialog(
        "Keep your license up to date.",
        "Upload a PDF, PNG or JPEG up to 5 MB. Administration will review the new document.",
        [
          {
            name: "vehicle_id",
            label: "Your vehicle",
            options: selectVehicles(),
            value: d.vehicle_id,
            full: true,
          },
          {
            name: "file",
            label: "Vehicle license document",
            type: "file",
            full: true,
          },
          expiryField(),
        ],
        "license.submit",
        {},
        "Submit for review",
      );
      break;
    case "permit-request":
      formDialog(
        "Your next semester, connected.",
        "Apply with your active vehicle. You can reuse an existing unexpired license, or attach a replacement.",
        [
          {
            name: "vehicle_id",
            label: "Vehicle",
            options: selectVehicles(),
            value: state.vehicles.find((v) => v.active)?.id,
            full: true,
          },
          {
            name: "file",
            label: "License · PDF, PNG or JPEG",
            type: "file",
            optional: true,
            full: true,
            help: "Required for a vehicle without a saved unexpired license. Maximum 5 MB.",
          },
          expiryField(),
        ],
        "permit.request",
        {},
        "Submit application",
      );
      break;
    case "summer-proof":
      formDialog(
        "Add supporting enrollment proof.",
        "Attach supporting evidence to your pending permit. The documented permit review still requires its vehicle license.",
        [
          {
            name: "file",
            label: "Enrollment document",
            type: "file",
            full: true,
          },
        ],
        "permit.summer",
        d,
        "Upload proof",
      );
      break;
    case "permit-review":
      formDialog(
        "A considered decision.",
        "Check the attached license. Verify accessible authorization explicitly when issuing an accessible permit.",
        [
          {
            name: "approve",
            label: "Decision",
            options: [
              ["true", "Approve and issue permit"],
              ["false", "Reject application"],
            ],
            boolean: true,
            full: true,
          },
          {
            name: "accessible",
            label: "I verified accessible parking authorization",
            type: "checkbox",
            full: true,
            help: "Select only after verifying the applicant’s accessible-parking eligibility.",
          },
          reasonField(true),
        ],
        "permit.review",
        d,
        "Save decision",
      );
      break;
    case "license-review":
      formDialog(
        "Review this vehicle license.",
        "Inspect the document and future expiry before approving.",
        [
          {
            name: "approve",
            label: "Decision",
            options: [
              ["true", "Approve license"],
              ["false", "Reject license"],
            ],
            boolean: true,
            full: true,
          },
          reasonField(true),
        ],
        "license.review",
        d,
        "Save license review",
      );
      break;
    case "permit-zones": {
      const p = state.permits.find((p) => p.id === d.permit_id);
      formDialog(
        "The right zones for this pass.",
        "Select one or more zones matching the verified permit type. This change is audited.",
        [
          {
            name: "lot_ids",
            label: "Authorized zones",
            options: state.lots
              .filter((l) => l.zone === p.type)
              .map((l) => [l.id, l.name]),
            multiple: true,
            value: state.lots
              .filter((l) => p.zones.includes(l.name))
              .map((l) => l.id),
            full: true,
            help: "Use Ctrl/Cmd to select multiple zones.",
          },
        ],
        "permit.zones",
        d,
        "Assign eligible zones",
      );
      break;
    }
    case "permit-suspend":
      formDialog(
        "Suspend campus access.",
        "Suspend this issued permit for a defined period. The decision is recorded and the member notified.",
        [
          {
            name: "days",
            label: "Suspension days",
            type: "number",
            min: 1,
            max: 365,
            value: 14,
          },
          reasonField(),
        ],
        "permit.suspend",
        d,
        "Suspend permit",
      );
      break;
    case "permit-cancel":
      formDialog(
        "Cancel this permit.",
        "Cancellation ends this authorization. The decision is recorded and the member notified.",
        [reasonField()],
        "permit.cancel",
        d,
        "Cancel permit",
      );
      break;
    case "guest-request": {
      const start = new Date(now().getTime() + 15 * 60000),
        end = new Date(start.getTime() + 4 * 3600000);
      const fields = [
        {
          name: "name",
          label: "Guest full name",
          placeholder: "e.g. Omar Ali",
          value: isGuest() ? state.user.name : "",
          readonly: isGuest(),
        },
        {
          name: "email",
          label: "Guest email",
          type: "email",
          placeholder: "e.g. omar@example.com",
          value: isGuest() ? state.user.email : "",
          readonly: isGuest(),
        },
        {
          name: "plate",
          label: "Guest license plate",
          placeholder: "e.g. GST123",
        },
        {
          name: "national_id",
          label: "Identity reference",
          placeholder: "e.g. DEMO123456",
          help: "Use a fictional ID. Security will compare the same reference.",
        },
        { name: "make", label: "Vehicle brand", placeholder: "e.g. Toyota" },
        { name: "model", label: "Vehicle model", placeholder: "e.g. Corolla" },
        { name: "color", label: "Vehicle color", placeholder: "e.g. Blue" },
        {
          name: "lot_id",
          label: "Visitor zone",
          options: selectLots(true),
          value: state.lots.find((l) => l.zone === "visitor")?.id,
        },
        {
          name: "purpose",
          label: "Purpose of visit",
          placeholder: "e.g. Research meeting",
          full: true,
        },
        {
          name: "valid_from",
          label: "Visit start · UTC",
          type: "datetime-local",
          value: inputDate(start),
        },
        {
          name: "valid_to",
          label: "Visit end · UTC",
          type: "datetime-local",
          value: inputDate(end),
          help: "Maximum visit duration is 24 hours.",
        },
      ];
      if (isGuest())
        fields.push({
          name: "host_email",
          label: "University host email",
          type: "email",
          placeholder: "e.g. student@campus.example",
          full: true,
        });
      else
        fields.push({
          name: "automatic",
          label: "Request trusted-host automatic approval",
          type: "checkbox",
          full: true,
          help: "Faculty/staff only, after a completed previous visit and with no outstanding fines. Other requests enter manual review.",
        });
      formDialog(
        "Make room for a warm welcome.",
        "Plan a visitor’s arrival. Your date/time input uses UTC. Pass details display in Cairo time.",
        fields,
        "guest.request",
        {},
        "Request guest pass",
      );
      break;
    }
    case "guest-review":
      formDialog(
        "Welcome, with confidence.",
        "Review host contact and visit details. A guard approving this request must match the guest’s original identity reference.",
        [
          {
            name: "approve",
            label: "Decision",
            options: [
              ["true", "Approve guest pass"],
              ["false", "Reject guest request"],
            ],
            boolean: true,
            full: true,
          },
          ...(!isAdmin()
            ? [
                {
                  name: "identity",
                  label: "Presented identity reference",
                  placeholder: "e.g. DEMO123456",
                  optional: true,
                  full: true,
                  help: "Required when a security guard approves. Must match the original reference.",
                },
              ]
            : []),
          reasonField(true),
        ],
        "guest.review",
        d,
        "Save guest decision",
      );
      break;
    case "queue-join":
      confirmation(
        "Join this zone’s waitlist?",
        "An eligible permit and a full zone are required. You will receive your queue position.",
        "queue.join",
        d,
      );
      break;
    case "queue-leave":
      confirmation(
        "Leave this waitlist?",
        "Your position will be released.",
        "queue.leave",
        d,
      );
      break;
    case "reservation-confirm":
      await quickCommand("reservation.confirm", d);
      break;
    case "reservation-cancel":
      confirmation(
        "Release this space offer?",
        "The next eligible waiting member may be offered the space.",
        "reservation.cancel",
        d,
      );
      break;
    case "gate-entry":
      formDialog(
        "A smooth arrival.",
        "Choose the gate and read the plate. Paste a guest or permit QR token when using QR access.",
        [
          {
            name: "gate_id",
            label: "Gate",
            options: selectGates(),
            value: d.gate_id,
            full: true,
          },
          {
            name: "plate",
            label: "Vehicle plate",
            placeholder: "e.g. ABC123",
            full: true,
          },
          {
            name: "qr",
            label: "QR token",
            placeholder: "Paste the pass token, or leave blank for plate entry",
            optional: true,
            full: true,
          },
        ],
        "gate.enter",
        {},
        "Validate entry",
      );
      break;
    case "gate-exit":
      formDialog(
        "On to the next thing.",
        "Record the exit at the lot where the vehicle is currently admitted.",
        [
          {
            name: "gate_id",
            label: "Gate",
            options: selectGates(),
            value: d.gate_id,
            full: true,
          },
          {
            name: "plate",
            label: "Departing vehicle plate",
            placeholder: "e.g. ABC123",
            full: true,
          },
        ],
        "gate.exit",
        {},
        "Record exit",
      );
      break;
    case "gate-scan":
      formDialog(
        "Read the road ahead.",
        "Simulate a camera reading. Confidence under 0.8 keeps the barrier closed and requests manual review.",
        [
          {
            name: "gate_id",
            label: "Gate",
            options: selectGates(),
            full: true,
          },
          {
            name: "plate",
            label: "ANPR plate reading",
            placeholder: "e.g. ABC123",
          },
          {
            name: "confidence",
            label: "Recognition confidence",
            type: "number",
            min: 0,
            max: 1,
            step: 0.01,
            value: 1,
          },
        ],
        "gate.scan",
        {},
        "Scan plate",
      );
      break;
    case "gate-manual":
      modal(
        "Make a documented decision.",
        "A manual override must reference a matching entry denial and include your reason.",
        `<div class="form-fields">${btn("Override a recorded denial", "gate-override", d, "primary", "shield")}${btn("Refuse entry with a reason", "gate-deny", d, "subtle", "close")}</div>`,
      );
      break;
    case "gate-override":
      formDialog(
        "Review an entry denial.",
        "Select the original denial. The plate and gate must match. Each denial can be overridden only once.",
        [
          {
            name: "gate_id",
            label: "Gate",
            options: selectGates(),
            value: d.gate_id,
            full: true,
          },
          {
            name: "denial_id",
            label: "Original entry denial",
            options: state.logs
              .filter((e) => e.event === "ENTRY_DENIED")
              .map((e) => [e.id, `${e.plate} · ${fmt(e.time)} · ${e.reason}`]),
            full: true,
          },
          {
            name: "plate",
            label: "Vehicle plate",
            placeholder: "e.g. ABC123",
            full: true,
          },
          reasonField(),
        ],
        "gate.override",
        {},
        "Authorize manual entry",
      );
      break;
    case "gate-deny":
      formDialog(
        "Record a refusal.",
        "The barrier stays closed and your reason is stored in the audit trail.",
        [
          {
            name: "gate_id",
            label: "Gate",
            options: selectGates(),
            value: d.gate_id,
            full: true,
          },
          {
            name: "plate",
            label: "Vehicle plate",
            placeholder: "e.g. ABC123",
            full: true,
          },
          reasonField(),
        ],
        "gate.deny",
        {},
        "Deny entry",
      );
      break;
    case "gate-tools": {
      const g = state.gates.find((g) => g.id === d.gate_id);
      modal(
        "A connection you can count on.",
        g.name + " · " + (g.online ? "Online" : "Offline"),
        note(
          "Prepare a cache before going offline. It belongs to the operator who prepared it and expires after " +
            state.policy.offline_cache_minutes +
            " minutes.",
        ) +
          `<div class="form-fields">${btn("Prepare offline cache", "gate-cache", d, "primary", "download")}${g.online ? btn("Disconnect this gate", "gate-disconnect", d, "subtle", "link") : btn("Reconnect & sync queued events", "gate-sync", d, "primary", "refresh")}${btn("Close barrier", "gate-close", d, "subtle", "gate")}</div>`,
      );
      break;
    }
    case "gate-cache":
    case "gate-disconnect":
    case "gate-sync":
    case "gate-close": {
      const r = await quickCommand(name.replace("-", "."), d);
      if (r) $("#modal").close();
      break;
    }
    case "sensor-update":
      formDialog(
        "A reading from the space.",
        "Submit a sensor observation. A free sensor reading does not erase a separately recorded gate admission.",
        [
          {
            name: "occupied",
            label: "Sensor reading",
            options: [
              ["true", "Occupied"],
              ["false", "Free"],
            ],
            boolean: true,
            full: true,
          },
          {
            name: "observed_at",
            label: "Observation time · UTC",
            type: "datetime-local",
            optional: true,
            help: "Leave blank for current demo time. Stale and conflicting observations are rejected.",
            full: true,
          },
        ],
        "sensor.update",
        d,
        "Update sensor",
      );
      break;
    case "sensor-correct":
      formDialog(
        "Put the record right.",
        "This audited correction records the previous and new values, reason, time and your employee identity.",
        [
          {
            name: "occupied",
            label: "Correct occupancy",
            options: [
              ["true", "Occupied"],
              ["false", "Free"],
            ],
            boolean: true,
            full: true,
          },
          reasonField(),
        ],
        "sensor.correct",
        d,
        "Save audited correction",
      );
      break;
    case "log-correct":
      formDialog(
        "Keep the history accurate.",
        "Correct a historical gate plate. The original value and your explanation remain in an amendment event.",
        [
          {
            name: "log_id",
            label: "Original gate record",
            options: state.logs
              .filter((e) => e.gate_id && e.event !== "GATE_RECORD_CORRECTED")
              .map((e) => [e.id, `${fmt(e.time)} · ${e.event} · ${e.plate}`]),
            full: true,
          },
          {
            name: "plate",
            label: "Correct plate",
            placeholder: "e.g. ABC123",
            full: true,
          },
          reasonField(),
        ],
        "log.correct",
        {},
        "Save amendment",
      );
      break;
    case "permit-check":
      formDialog(
        "Is this the right zone?",
        "Check an active vehicle’s current permit against a specific parking zone.",
        [
          {
            name: "plate",
            label: "Vehicle plate",
            placeholder: "e.g. ABC123",
            full: true,
          },
          {
            name: "lot_id",
            label: "Observed parking zone",
            options: selectLots(),
            full: true,
          },
        ],
        "permit.check",
        {},
        "Check authorization",
      );
      break;
    case "violation-log":
      formDialog(
        "A clear, complete record.",
        "Choose a published violation and attach photographic evidence. The fixed fine is applied to the vehicle owner or guest’s host.",
        [
          { name: "plate", label: "Vehicle plate", placeholder: "e.g. ABC123" },
          { name: "lot_id", label: "Parking zone", options: selectLots() },
          {
            name: "code",
            label: "Published violation",
            options: state.rules.map((r) => [
              r.code,
              `${r.name} · ${r.amount} EGP`,
            ]),
            full: true,
          },
          {
            name: "file",
            label: "Evidence photo · PNG or JPEG",
            type: "file",
            accept: ".png,.jpg,.jpeg",
            full: true,
            help: "Photographic evidence is required. Maximum 5 MB.",
          },
        ],
        "violation.log",
        {},
        "Record citation",
      );
      break;
    case "fine-pay": {
      const f = state.fines.find((f) => f.id === d.fine_id);
      formDialog(
        "Settle it simply.",
        `${f.amount} EGP · ${f.name}. The amount is calculated by the server. Use only the demo gateway outcomes.`,
        [
          {
            name: "method",
            label: "Payment method",
            options: [
              ["card", "Demo card"],
              ["wallet", "Demo wallet"],
            ],
            value: "card",
          },
          {
            name: "token",
            label: "Demo gateway result",
            options: [
              ["approve", "Approve payment"],
              ["decline", "Decline payment"],
              ["error", "Gateway error"],
            ],
            value: "approve",
          },
          {
            name: "request_id",
            label: "Payment retry ID",
            placeholder: "e.g. attempt-001",
            optional: true,
            full: true,
            help: "Reuse this ID for a network retry. After a decline, use a new ID for a new attempt.",
          },
        ],
        "fine.pay",
        d,
        "Process demo payment",
      );
      break;
    }
    case "fine-appeal":
      formDialog(
        "Your side of the story.",
        "Submit within 14 days of the fine’s issue. The balance enters review while administration considers your statement.",
        [
          {
            name: "statement",
            label: "Why are you appealing?",
            type: "textarea",
            placeholder:
              "e.g. My permit was active and I have supporting evidence.",
            full: true,
          },
        ],
        "fine.appeal",
        d,
        "Submit appeal",
      );
      break;
    case "appeal-review":
      formDialog(
        "A fair resolution.",
        "Record your decision and reason. A reduced amount must be positive and below the current fine.",
        [
          {
            name: "decision",
            label: "Appeal decision",
            options: [
              ["reject", "Reject appeal · retain fine"],
              ["cancel", "Cancel fine"],
              ["reduce", "Reduce fine"],
            ],
            full: true,
          },
          {
            name: "amount",
            label: "Reduced amount · EGP",
            type: "number",
            min: 0.01,
            step: 0.01,
            optional: true,
            help: "Required only when reducing the fine.",
            full: true,
          },
          reasonField(),
        ],
        "appeal.review",
        d,
        "Save resolution",
      );
      break;
    case "rule-add":
      formDialog(
        "Make the rule clear.",
        "Create a unique published violation code and its fixed fine.",
        [
          {
            name: "code",
            label: "Violation code",
            placeholder: "e.g. BLOCKED_EXIT",
            full: true,
          },
          {
            name: "name",
            label: "Violation name",
            placeholder: "e.g. Blocked exit",
            full: true,
          },
          {
            name: "amount",
            label: "Fixed fine · EGP",
            type: "number",
            min: 0,
            step: 0.01,
            placeholder: "e.g. 150",
            full: true,
          },
        ],
        "rule.add",
        {},
        "Publish violation",
      );
      break;
    case "lot-add":
      formDialog(
        "Configure a campus zone.",
        "Create a parking zone with individual demo bays and an entrance gate. Existing permits require explicit zone assignment before using a new zone.",
        [
          {
            name: "name",
            label: "Parking zone name",
            placeholder: "e.g. Lot A",
            full: true,
          },
          {
            name: "zone",
            label: "Zone eligibility",
            options: [
              ["student", "Student"],
              ["faculty_staff", "Faculty / staff"],
              ["visitor", "Visitor"],
              ["accessible", "Accessible"],
            ],
          },
          {
            name: "capacity",
            label: "Total spaces",
            type: "number",
            min: 1,
            max: 1000,
            value: 50,
          },
        ],
        "lot.add",
        {},
        "Configure zone",
      );
      break;
    case "rule-amount":
      formDialog(
        "Keep published fines current.",
        "This updates the published rate for future citations. Existing fine amounts retain their recorded values.",
        [
          {
            name: "amount",
            label: "New published amount · EGP",
            type: "number",
            min: 0,
            step: 0.01,
            value: state.rules.find((r) => r.code === d.code)?.amount,
            full: true,
          },
        ],
        "rule.amount",
        d,
        "Update fine rate",
      );
      break;
    case "vehicle-emergency":
      confirmation(
        "Authorize emergency access?",
        "This vehicle will have emergency access, including controlled overflow when a lot is full. The authorization is audited.",
        "vehicle.emergency",
        d,
      );
      break;
    case "clock-advance":
      formDialog(
        "See the next chapter.",
        "Advance only the campus demo clock. All expiry, review, waitlist and overdue checks run immediately. This cannot move time backward.",
        [
          {
            name: "minutes",
            label: "Minutes to advance",
            type: "number",
            min: 1,
            max: 5270400,
            value: 15,
            full: true,
            help: "15 = fifteen minutes · 1440 = one day · 43200 = thirty days",
          },
        ],
        "clock.advance",
        {},
        "Advance demo time",
      );
      break;
    case "report-generate":
      formDialog(
        "A clearer view of your campus.",
        "Choose your report’s date range. Includes observed utilization, peak demand and dated access events.",
        [
          {
            name: "start",
            label: "Report starts · UTC",
            type: "datetime-local",
            value: inputDate(new Date(now().getTime() - 30 * 86400000)),
          },
          {
            name: "end",
            label: "Report ends · UTC",
            type: "datetime-local",
            value: inputDate(new Date(now().getTime() + 86400000)),
          },
        ],
        "report.generate",
        {},
        "Generate report",
      );
      break;
    case "profile-edit":
      formDialog(
        "Make it yours.",
        "Update your profile name and contact email.",
        [
          {
            name: "name",
            label: "Full name",
            value: state.user.name,
            full: true,
          },
          {
            name: "email",
            label: "Email address",
            type: "email",
            value: state.user.email,
            full: true,
          },
        ],
        "profile",
        {},
        "Update profile",
      );
      break;
    case "qr":
      modal(
        d.title,
        "Present this QR or copy its token for the simulated gate. The server still verifies the pass, plate, time and zone.",
        `<div class="qr-view"><img src="/api/qr?token=${encodeURIComponent(d.token)}" alt="Scannable QR parking pass"><div class="qr-token">${esc(d.token)}</div>${btn("Copy pass token", "copy", { text: d.token }, "primary", "qr")}</div>`,
      );
      break;
    case "copy":
      try {
        await navigator.clipboard.writeText(d.text);
        toast("Pass token copied.");
      } catch (e) {
        toast("Select the displayed token and copy it with Ctrl+C.");
      }
      break;
    case "lot-detail": {
      const l = state.lots.find((l) => l.id === d.id);
      modal(
        l.name,
        nice(l.zone) + " zone · Live availability",
        `<div class="lot-count">${l.free}<small> / ${l.capacity} spaces free</small></div><dl class="details-grid">${detail("Waiting", l.waiting)}${detail("Eligibility", l.eligible ? "Your permit covers this zone" : l.zone === "accessible" ? "Verified accessible permit required" : l.zone === "visitor" ? "Approved guest pass required" : nice(l.zone) + " permit required")}${detail("Allocation", "First come, first served")}${detail("Occupied", l.occupied)}</dl><p class="source-note">This is a schematic zone view. Individual bay readings are supplied by simulated sensors. Guest allocations and reservation holds are included in the available count.</p><div class="modal-footer">${isMember() && !l.free ? btn("Join waitlist", "queue-join", { lot_id: l.id }, "primary", "queue") : navButton("View all zones", "parking", "map", "primary")}</div>`,
      );
      break;
    }
    case "tests-run-all":
      await runTests(testItems.map((t) => t.id));
      break;
    case "tests-run-filter":
      await runTests(
        testItems
          .filter(
            (t) =>
              (testFilter === "all" || t.group === testFilter) &&
              (t.title + " " + t.code + " " + t.module)
                .toLowerCase()
                .includes(testQuery.toLowerCase()),
          )
          .map((t) => t.id),
      );
      break;
    case "test-run":
      await runTests([d.id]);
      break;
    case "test-detail": {
      const t = testItems.find((t) => t.id === d.id);
      const plan = acceptancePlans.find((p) => p.id === t.code);
      const ev = testJob?.events
        .filter((e) => e.id === t.id && e.detail)
        .at(-1);
      modal(
        t.code + " · " + t.title,
        nice(t.group) + " · " + t.module,
        `${plan ? `<div class="eyebrow">Original Phase 2 · Section 10</div><h3>${esc(plan.requirement)}</h3><p class="source-note">${esc(plan.objective)}</p><div class="section-title"><h3>Inputs & preconditions</h3></div><p class="source-note">${esc(plan.preconditions)}</p><div class="section-title"><h3>Expected outcome</h3></div><p class="source-note">${esc(plan.expected)}</p>` : ""}<p class="source-note">This is the original executable test. Its arrange, act and assertions show the exact preconditions and expected outcomes.</p><pre class="source-output">${esc(t.source)}</pre>${ev ? `<div class="section-title"><h3>Execution details</h3></div><pre class="source-output">${esc(ev.detail)}</pre>` : ""}<div class="modal-footer">${isAdmin() ? btn("Run this original case", "test-run", { id: t.id }, "primary", "play") : ""}</div>`,
      );
      break;
    }
    case "scenario": {
      const s = scenarios.find((s) => s.id === d.id);
      activeScenario = s;
      modal(
        s.title,
        s.code + " · " + s.roles,
        `<ol class="checklist">${s.steps.map((t) => `<li>${esc(t)}</li>`).join("")}</ol><p class="source-note">Use a separate browser profile or private window for simultaneous roles. Signing out preserves records. Automated checks use their own isolated data.</p><div class="modal-footer">${btn("Download these steps", "download-text", { text: s.title + "\n" + s.code + "\n\n" + s.steps.map((t, i) => i + 1 + ". " + t).join("\n"), filename: s.id + "-manual-journey.txt" }, "subtle", "download")}${navButton("Open workspace", s.page, "arrow", "primary")}</div>`,
      );
      break;
    }
  }
}
function openPalette() {
  const overlay = $("#palette");
  overlay.hidden = false;
  overlay.innerHTML = `<div class="palette-box" role="dialog" aria-modal="true" aria-label="Find a workspace"><div class="palette-search">${icon("search")}<input id="palette-input" placeholder="Where would you like to go?" autocomplete="off"><button class="icon-button" data-action="close-palette" aria-label="Close search">${icon("close")}</button></div><div class="palette-results"></div></div>`;
  const items = Object.values(navigation()).flat();
  const fill = () => {
    $(".palette-results").innerHTML =
      items
        .filter((n) =>
          n[1].toLowerCase().includes($("#palette-input").value.toLowerCase()),
        )
        .map(
          ([id, title, sym]) =>
            `<button class="palette-item" data-nav="${id}">${icon(sym)}${title}<small>Open workspace ${icon("arrow")}</small></button>`,
        )
        .join("") || '<p class="source-note">No matching workspace.</p>';
  };
  fill();
  $("#palette-input").addEventListener("input", fill);
  $("#palette-input").addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      $(".palette-item")?.focus();
    }
  });
  $("#palette-input").focus();
}
document.addEventListener("click", async (e) => {
  const nav = e.target.closest("[data-nav]");
  if (nav) {
    e.preventDefault();
    $("#modal").close();
    $("#palette").hidden = true;
    navigate(nav.dataset.nav);
    return;
  }
  const demo = e.target.closest("[data-demo]");
  if (demo) {
    $("#login-user").value = demo.dataset.demo;
    $("#login-password").value = "Campus-demo-2026";
    $("#login-form").requestSubmit();
    return;
  }
  const filter = e.target.closest("[data-test-filter]");
  if (filter) {
    testFilter = filter.dataset.testFilter;
    renderPage();
    return;
  }
  const button = e.target.closest("[data-action]");
  if (!button) return;
  if (button.dataset.action === "close-palette") {
    $("#palette").hidden = true;
    return;
  }
  try {
    await action(
      button.dataset.action,
      JSON.parse(button.dataset.payload || "{}"),
    );
  } catch (error) {
    toast(error.message, true);
  }
});
document.addEventListener("submit", async (e) => {
  const form = e.target;
  if (form.id === "login-form") {
    e.preventDefault();
    if (busy) return;
    busy = true;
    const b = $("button[type=submit]", form),
      original = b.innerHTML;
    b.disabled = true;
    b.textContent = "Connecting…";
    $("#login-error").textContent = "";
    try {
      await signIn(
        Object.fromEntries(new FormData(form)),
        form.dataset.guest === "true",
      );
    } catch (error) {
      $("#login-error").textContent = error.message;
    } finally {
      busy = false;
      if (b.isConnected) {
        b.disabled = false;
        b.innerHTML = original;
      }
    }
  }
  if (form.id === "onboarding-form") {
    e.preventDefault();
    if (busy) return;
    busy = true;
    const b = $("button[type=submit]", form);
    b.disabled = true;
    try {
      await api("action", {
        action: "vehicle.register",
        data: Object.fromEntries(new FormData(form)),
      });
      state = await api("state");
      page = "overview";
      shell();
      startRefresh();
      toast("Registration Successful");
    } catch (error) {
      $(".form-error", form).textContent = error.message;
    } finally {
      busy = false;
      b.disabled = false;
    }
  }
});
document.addEventListener("input", (e) => {
  if (e.target.id === "test-search") {
    testQuery = e.target.value;
    const pos = e.target.selectionStart;
    renderPage();
    $("#test-search").focus();
    $("#test-search").setSelectionRange(pos, pos);
  }
});
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && state) {
    e.preventDefault();
    openPalette();
  }
  if (e.key === "Escape") {
    $("#palette").hidden = true;
    $(".shell")?.classList.remove("nav-open");
  }
  if (["Enter", " "].includes(e.key) && e.target.matches(".map-parking")) {
    e.preventDefault();
    e.target.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  }
  if (e.key === "Tab" && !$("#palette").hidden) {
    const focusables = $$("input,button", $("#palette")),
      first = focusables[0],
      last = focusables.at(-1);
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
});
$("#palette").addEventListener("click", (e) => {
  if (e.target.id === "palette") $("#palette").hidden = true;
});
window.addEventListener("hashchange", () => {
  if (state) navigate(location.hash.slice(1));
});
(async () => {
  try {
    state = await api("state");
  } catch (e) {
    login();
    return;
  }
  try {
    if (state.registration_required) onboarding();
    else {
      page =
        location.hash.slice(1) === "tests"
          ? "overview"
          : location.hash.slice(1) || "overview";
      shell();
      navigate(page);
      startRefresh();
    }
  } catch (e) {
    console.error("Workspace initialization failed", e);
    page = "overview";
    shell();
    startRefresh();
    toast(
      "Could not open that workspace. Your campus records are preserved.",
      true,
    );
  }
})();
