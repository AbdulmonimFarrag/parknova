/* Silver automotive presentation over the existing, role-checked controllers. */
"use strict";
let fineTab = "records",
  fineStatus = "all";
const previousNavigation = navigation,
  previousParking = parking,
  previousGates = gates;
navigation = function () {
  const n = previousNavigation();
  if (isGuard()) n.ops.splice(1, 0, ["scanner", "Scan license plate", "eye"]);
  return n;
};

function autoHero(kicker, title, description, actions = "", kind = "") {
  return `<header class="auto-hero ${kind}"><div class="hero-grain"></div><div class="auto-hero-content"><div class="eyebrow"><span class="chrome-dot"></span>${esc(kicker)}</div><h1>${esc(title)}</h1><p>${esc(description)}</p><div class="hero-actions">${actions}</div></div><div class="hero-stamp"><span class="hero-stamp-p">P</span><span>SMART CAMPUS<br><small>INTELLIGENT PARKING SYSTEM</small></span></div></header>`;
}
function worldPanel() {
  return `<section class="parking-world glass original-campus" data-parking-world><div class="world-header"><div><span class="eyebrow">LIVE CAMPUS / ORIGINAL 3D MODEL</span><h2>Explore the campus  /  choose a zone</h2></div></div><div class="world-canvas c3d"><div class="world-loading"><strong>Building your campus / </strong><span>Preparing the original campus model</span></div></div><div class="world-focus glass"><div><span class="eyebrow">YOUR VIEW</span><h3 class="world-focus-name">Entire campus</h3><p class="world-focus-availability">Live availability from campus records</p></div><button class="btn subtle small" data-world="reset">Campus overview ${icon("map")}</button></div><div class="world-zones">${state.lots.map((l, i) => `<button class="zone-switch" data-world-zone="${attr(l.id)}" aria-pressed="false"><span class="zone-index">${String(i + 1).padStart(2, "0")}</span><span><strong>${esc(l.name)}</strong><small>${l.free} / ${l.capacity} free</small></span></button>`).join("")}</div><div class="world-foot"><div class="world-legend"><span><i></i>Available</span><span><i class="occupied"></i>Occupied</span><span><i class="reserved"></i>Reserved</span></div><span>Live bay data  /  Moving traffic, barriers and pedestrians are visual simulation</span></div></section>`;
}
campusMap = function () {
  return worldPanel();
};
overview = function () {
  const general = state.lots.filter((l) => l.zone !== "accessible"),
    free = general.reduce((n, l) => n + l.free, 0),
    total = general.reduce((n, l) => n + l.capacity, 0),
    p =
      state.permits.find((p) => p.status === "issued") || state.permits.at(-1);
  const due = state.fines
    .filter((f) => ["unpaid", "overdue"].includes(f.status))
    .reduce((n, f) => n + Number(f.amount), 0);
  return (
    autoHero(
      "WELCOME TO YOUR SMART CAMPUS",
      `The drive. Reimagined.`,
      `Welcome back, ${state.user.name.split(" ")[0]}. Your space, your access, your entire campus — connected.`,
      navButton("Explore parking", "parking", "map", "primary") +
        (isGuard()
          ? navButton("Open plate scanner", "scanner", "eye", "subtle")
          : isMember()
            ? navButton("My digital permit", "permits", "permit", "subtle")
            : ""),
      "overview-hero",
    ) +
    `<div class="stats auto-stats">${stat("General spaces available", free, "of " + total + " total", "car", badge("issued", "Live"))}${stat("Connected parking zones", state.lots.length, "named zones", "map")}${stat(isMember() ? "My vehicles" : "Requests to review", isMember() ? state.vehicles.length : state.permits.filter((p) => p.status === "pending").length + state.guests.filter((g) => g.status === "pending").length, isMember() ? "of 2 registered" : "pending decisions", "permit")}${stat(isMember() ? "Outstanding balance" : "My notifications", isMember() ? due : state.notifications.length, isMember() ? "EGP" : "campus updates", isMember() ? "wallet" : "bell")}</div>` +
    worldPanel() +
    `<div class="auto-overview-bottom"><section class="glass panel"><div class="panel-header"><div><div class="eyebrow">YOUR NEXT MOVE</div><h2>Everything within reach.</h2></div>${icon("car")}</div><div class="quick-grid">${(isMember()
      ? [
          ["My vehicles", "Your connected garage", "car", "vehicles"],
          ["Digital permits", "Your campus authorization", "permit", "permits"],
          [
            "Violations & payments",
            "A clear view of your account",
            "wallet",
            "fines",
          ],
        ]
      : isGuest()
        ? [
            ["My visits", "Your invitation to campus", "people", "guests"],
            ["Parking guide", "Arrive with confidence", "map", "rules"],
            [
              "Your inbox",
              "Every update in one place",
              "bell",
              "notifications",
            ],
          ]
        : [
            [
              "Gate control",
              "Every arrival accounted for",
              "gate",
              isGuard() ? "gates" : "enforcement",
            ],
            ["Parking guide", "Know your campus parking rules", "map", "rules"],
            [
              "Campus operations",
              "Your role workspace",
              "shield",
              isAdmin() ? "admin" : isGuard() ? "guest-review" : "enforcement",
            ],
          ]
    )
      .map(
        ([title, sub, sym, target]) =>
          `<button class="quick-action" data-nav="${target}"><span class="auto-icon">${icon(sym)}</span><span>${title}<small>${sub}</small></span></button>`,
      )
      .join(
        "",
      )}</div></section><section class="glass panel auto-permit"><div class="panel-header"><h2>${isMember() ? "Your campus credential" : "Connected campus access"}</h2>${p ? badge(p.status) : icon("shield")}</div>${digitalCard(isMember() ? p : null)}<div class="record-actions">${isMember() ? navButton("View my permit", "permits", "qr", "subtle") : navButton("View updates", "notifications", "bell", "subtle")}</div></section></div>`
  );
};
parking = function () {
  const original = previousParking(),
    start = original.indexOf('<div class="cards-grid">');
  return (
    autoHero(
      "PARKING MAP / LIVE DIGITAL TWIN",
      "Choose your zone. Take a closer look.",
      "Explore every named parking area, zoom into individual bays and watch arrivals change the live scene.",
      navButton("Parking rules", "rules", "map", "subtle"),
      "map-hero",
    ) +
    worldPanel() +
    `<div class="section-title"><div><div class="eyebrow">GROUND TRUTH</div><h2>Every zone. Every actual bay.</h2></div><span class="badge neutral">Updates automatically</span></div>` +
    original.slice(start)
  );
};
gates = function () {
  return (
    autoHero(
      "SECURITY / ENTRY OPERATIONS",
      "A clearer view of every arrival.",
      "Read a plate from a camera or car photo. Verify the actual vehicle, permit, zone and available capacity.",
      navButton("Scan a license plate", "scanner", "eye", "primary"),
    ) + previousGates()
  );
};

function paymentHistory() {
  const payments = state.fines.flatMap((f) =>
    f.payments.map((p) => ({ ...p, plate: f.plate, code: f.code, fine: f.id })),
  );
  return payments.length
    ? table(
        [
          "Payment reference",
          "Vehicle / citation",
          "Date & time",
          "Amount",
          "Status",
          "Receipt",
        ],
        payments.map((p) => [
          `<span class="mono">${esc(p.id.slice(0, 12))}</span>`,
          esc(p.plate) + `<small>${esc(p.code)}</small>`,
          fmt(p.paid_at),
          esc(p.amount) + " EGP",
          badge(p.status),
          p.receipt
            ? btn(
                "View receipt",
                "receipt",
                { text: p.receipt },
                "small subtle",
                "file",
              )
            : "—",
        ]),
      )
    : empty(
        "No payment attempts yet.",
        "Every approved, declined or failed payment attempt will appear here.",
      );
}
function paymentBadge(status) {
  return `<span class="badge fine-badge status-${attr(status)}">${esc(nice(status))}</span>`;
}
function fineRecords() {
  const items = state.fines.filter(
    (f) =>
      fineStatus === "all" ||
      (fineStatus === "unpaid"
        ? ["unpaid", "overdue"].includes(f.status)
        : f.status === fineStatus),
  );
  return `<section class="glass violation-main"><div class="violation-heading"><h2>${icon("car")}My violations <span>(${state.fines.length})</span></h2><label class="status-filter">${icon("settings")}<select id="fine-status-filter" aria-label="Filter violations"><option value="all" ${fineStatus === "all" ? "selected" : ""}>All statuses</option><option value="unpaid" ${fineStatus === "unpaid" ? "selected" : ""}>Unpaid & overdue</option><option value="paid" ${fineStatus === "paid" ? "selected" : ""}>Paid</option><option value="under_review" ${fineStatus === "under_review" ? "selected" : ""}>Under review</option><option value="cancelled" ${fineStatus === "cancelled" ? "selected" : ""}>Cancelled</option></select></label></div>${items.length ? `<div class="violation-table-scroll"><table class="violation-table"><thead><tr><th>#</th><th>Violation type</th><th>Evidence</th><th>Date & time</th><th>Location</th><th>Amount</th><th>Status</th><th>Actions</th></tr></thead><tbody>${items.map((f, i) => `<tr><td class="mono">V-${esc(f.id.slice(0, 5).toUpperCase())}</td><td><div class="violation-type"><span class="citation-symbol ${f.code.includes("ACCESS") ? "violet" : ""}">${icon(f.code === "OBSTRUCTION" ? "clock" : "shield")}</span><div><strong>${esc(f.name)}</strong><small>${esc(f.plate)} · ${esc(f.code)}</small></div></div></td><td><a class="evidence-image" href="${attr(f.evidence)}" target="_blank" rel="noopener"><img src="${attr(f.evidence)}" alt="Evidence for ${attr(f.plate)}" loading="lazy"><span>${icon("eye")}</span></a></td><td class="violation-date">${icon("clock")}${esc(shortDate(f.issued))}<small>${esc(new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Cairo", hour: "2-digit", minute: "2-digit" }).format(new Date(f.issued)))}</small></td><td>${icon("pin")}<span>${esc(f.lot || "Campus parking")}</span></td><td class="amount">EGP <strong>${esc(f.amount)}</strong></td><td>${paymentBadge(f.status)}</td><td><div class="fine-actions">${["unpaid", "overdue"].includes(f.status) ? btn("Pay now", "fine-pay", { fine_id: f.id }, "primary small", "wallet") : f.status === "paid" && f.payments.find((p) => p.receipt) ? btn("View receipt", "receipt", { text: f.payments.find((p) => p.receipt).receipt }, "subtle small", "file") : ""}${["unpaid", "overdue"].includes(f.status) ? btn("Appeal", "fine-appeal", { fine_id: f.id }, "subtle small", "shield") : ""}</div></td></tr>`).join("")}</tbody></table></div>` : empty(state.fines.length ? "No matching violations." : "Your record is clear.", "Your actual citations and their evidence will appear here. No example fines are added to your account.")}</section>`;
}
fines = function () {
  const unpaid = state.fines.filter((f) =>
      ["unpaid", "overdue"].includes(f.status),
    ),
    due = unpaid.reduce((n, f) => n + Number(f.amount), 0);
  const tabs = [
    ["records", "Violation records", "file"],
    ["payments", "Payment history", "clock"],
    ["appeals", "Disputes", "shield"],
    ["rules", "Rules & fines", "info"],
  ];
  const content =
    fineTab === "records"
      ? fineRecords()
      : fineTab === "payments"
        ? `<section class="glass panel"><div class="panel-header"><h2>Payment history</h2>${badge("neutral", "Server-priced transactions")}</div>${paymentHistory()}</section>`
        : fineTab === "appeals"
          ? `<section class="glass panel"><div class="panel-header"><h2>Disputes & decisions</h2>${btn("Submit a dispute", "fines-dispute", {}, "primary small", "shield")}</div>${
              state.appeals.length
                ? table(
                    [
                      "Vehicle",
                      "Your statement",
                      "Decision",
                      "Administration reason",
                    ],
                    state.appeals.map((a) => [
                      esc(a.plate),
                      esc(a.statement),
                      badge(a.decision || "pending"),
                      esc(a.reason || "Under review"),
                    ]),
                  )
                : empty(
                    "Your voice matters.",
                    "Appeal an eligible fine within 14 days. The administrator’s decision and any revised amount will appear here.",
                  )
            }</section>`
          : `<section class="glass panel"><div class="panel-header"><h2>Published rules & fines</h2>${navButton("Full parking guide", "rules", "map")}</div>${table(
              ["Violation code", "Description", "Published amount"],
              state.rules.map((r) => [
                esc(r.code),
                esc(r.name),
                "EGP " + esc(r.amount),
              ]),
            )}<p class="source-note">Fines are calculated by the backend. Appeal within 14 days. Unpaid fines become overdue after ${state.policy.fine_due_days} days.</p></section>`;
  return (
    autoHero(
      "YOUR ACCOUNT / VIOLATIONS & PAYMENTS",
      "Violations & Payments",
      "View your parking violations, pay securely in the demo gateway, or submit a dispute if you believe there is a mistake.",
      "",
      "payments-hero",
    ) +
    `<div class="payments-layout"><aside class="payments-sidebar"><section class="glass violation-summary"><h2>${icon("chart")}Violation summary</h2><div class="summary-balance"><div><strong>${state.fines.length}</strong><span>Total violations</span></div><div><strong><small>EGP</small> ${due.toFixed(2)}</strong><span>Outstanding balance</span></div></div>${btn(`Pay all (EGP ${due.toFixed(2)})`, "fines-pay-all", {}, "primary", "wallet")}<p>${unpaid.length} payable ${unpaid.length === 1 ? "citation" : "citations"} · balance verified by the server</p></section><nav class="glass payment-tabs" aria-label="Violations navigation">${tabs.map(([id, title, sym]) => `<button class="payment-tab ${fineTab === id ? "active" : ""}" data-fine-tab="${id}">${icon(sym)}${title}</button>`).join("")}</nav><div class="payment-assurance glass">${icon("shield")}<div>Clear records. Complete control.<small>Receipts and decisions stay on your account.</small></div></div></aside><div class="payments-body">${content}<div class="payment-feature-grid"><section class="glass payment-feature secure-payment"><div><h2>${icon("wallet")}Secure online payment</h2><p>Settle your fines with a clear record of every transaction.</p><div class="payment-method-badges"><span>CARD</span><span>WALLET</span><span class="sandbox-label">DEMO GATEWAY</span></div>${btn("Open payment history", "fines-history", {}, "subtle small", "arrow")}</div><div class="premium-bank-card" aria-hidden="true"><span>SMART CAMPUS</span><div class="card-chip"></div><strong>•••• &nbsp; •••• &nbsp; •••• &nbsp; 2026</strong><small>CAMPUS PAYMENT</small><i>P</i></div></section><section class="glass payment-feature dispute-feature"><div><h2>${icon("file")}Submit a dispute</h2><p>Think a violation was issued by mistake? Tell us your side within 14 days.</p>${btn("Submit dispute", "fines-dispute", {}, "primary", "file")}</div><div class="dispute-photos" aria-hidden="true"><span></span><span></span><i>${icon("file")}</i></div></section></div></div></div>`
  );
};
document.addEventListener("click", (e) => {
  const tab = e.target.closest("[data-fine-tab]");
  if (tab) {
    fineTab = tab.dataset.fineTab;
    renderPage();
    return;
  }
  const b = e.target.closest("[data-action]");
  if (!b) return;
  if (b.dataset.action === "fines-history") {
    fineTab = "payments";
    renderPage();
  }
  if (b.dataset.action === "fines-pay-all") {
    const due = state.fines.filter((f) =>
      ["unpaid", "overdue"].includes(f.status),
    );
    if (!due.length) {
      toast("There are no payable fines on this account.");
      return;
    }
    formDialog(
      "One clear balance.",
      `Pay ${due.length} fines for EGP ${due.reduce((n, f) => n + Number(f.amount), 0).toFixed(2)}. Every amount is verified by the server.`,
      [
        {
          name: "method",
          label: "Demo payment method",
          options: [
            ["card", "Demo card"],
            ["wallet", "Demo wallet"],
          ],
          value: "card",
        },
        {
          name: "token",
          label: "Gateway outcome",
          options: [
            ["approve", "Approve payments"],
            ["decline", "Decline payments"],
            ["error", "Gateway error"],
          ],
          value: "approve",
        },
      ],
      "fine.pay-all",
      { batch_id: crypto.randomUUID() },
      "Pay outstanding fines",
    );
  }
  if (b.dataset.action === "fines-dispute") {
    const items = state.fines.filter((f) =>
      ["unpaid", "overdue"].includes(f.status),
    );
    if (!items.length) {
      toast("No unpaid citation is eligible for a new dispute.");
      return;
    }
    if (items.length === 1) {
      action("fine-appeal", { fine_id: items[0].id });
      return;
    }
    modal(
      "Which citation would you like to dispute?",
      "Choose the actual fine. The backend checks the 14-day appeal window.",
      `<div class="form-fields">${items.map((f) => btn(`${f.plate} · ${f.name} · EGP ${f.amount}`, "fine-appeal", { fine_id: f.id }, "subtle", "shield")).join("")}</div>`,
    );
  }
});
document.addEventListener("change", (e) => {
  if (e.target.id === "fine-status-filter") {
    fineStatus = e.target.value;
    renderPage();
  }
});
window.addEventListener("parking-world-ready", () => {
  if (state) window.ParkingWorld.mount(state);
});
window.addEventListener("parking-zone-fallback", (event) => {
  if (state?.lots.some((l) => l.id === event.detail.id))
    action("lot-detail", event.detail);
});
if (state && !state.registration_required && $("#page")) shell();
