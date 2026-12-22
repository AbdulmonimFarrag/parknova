/* Integration only. original-campus3d.js is byte-for-byte from ParkNova-Web.zip. */
import "./original-campus3d.js";

const codes = {
  student: "P1",
  faculty_staff: "P2",
  visitor: "P3",
  accessible: "P4",
};
let latest,
  selected = null,
  activeHost;
function sceneLots(state) {
  return Object.entries(codes).map(([zone, code]) => {
    const lots = state.lots.filter((l) => l.zone === zone);
    return {
      code,
      title: lots.map((l) => esc(l.name)).join(" / ") || zone,
      available: lots.reduce((n, l) => n + l.free, 0),
      freeWord: "free",
      fullWord: "Full",
      spots: lots.flatMap((l) =>
        l.spots.map((sp) => ({
          number: sp.number,
          occupied: sp.occupied,
          reserved: sp.reserved,
        })),
      ),
    };
  });
}
function describe() {
  if (!activeHost?.isConnected || !latest) return;
  const lot = latest.lots.find((l) => l.id === selected);
  activeHost.querySelector(".world-focus-name").textContent = lot
    ? lot.name
    : "Entire campus";
  activeHost.querySelector(".world-focus-availability").textContent = lot
    ? `${lot.free} of ${lot.capacity} spaces available`
    : `${latest.lots.reduce((n, l) => n + l.free, 0)} available across ${latest.lots.length} named zones`;
  activeHost
    .querySelectorAll("[data-world-zone]")
    .forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.worldZone === selected)),
    );
}
async function focus(id) {
  if (!latest) return;
  selected = id;
  const lot = latest.lots.find((l) => l.id === id);
  describe();
  if (window.Campus3D.supported)
    await window.Campus3D.fly(lot ? codes[lot.zone] : null);
  else if (lot) action("lot-detail", { id: lot.id });
}
window.ParkingWorld = {
  mount(state) {
    latest = state;
    activeHost = document.querySelector("[data-parking-world]");
    if (!activeHost) return;
    if (!state.lots.some((l) => l.id === selected)) selected = null;
    const host = activeHost.querySelector(".world-canvas"),
      lot = state.lots.find((l) => l.id === selected);
    try {
      const ok = window.Campus3D.mount(host, {
        lots: sceneLots(state),
        code: lot ? codes[lot.zone] : null,
        onZone: (code) =>
          focus(state.lots.find((l) => codes[l.zone] === code)?.id),
      });
      if (!ok) throw new Error("WebGL unavailable");
      activeHost.classList.add("world-ready");
    } catch (e) {
      activeHost.classList.add("world-fallback");
      host.querySelector(".world-loading").innerHTML =
        "<strong>3D is unavailable on this browser.</strong><span>Select a named zone below to view its live parking details.</span>";
    }
    describe();
  },
  focus,
  getState() {
    return {
      selected,
      bays: latest?.lots.reduce((n, l) => n + l.spots.length, 0),
      occupied: latest?.lots.reduce(
        (n, l) => n + l.spots.filter((s) => s.occupied).length,
        0,
      ),
      source: "original-campus3d.js",
    };
  },
};
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-world-zone]");
  if (b) focus(b.dataset.worldZone);
  if (e.target.closest('[data-world="reset"]')) focus(null);
});
window.dispatchEvent(new Event("parking-world-ready"));
