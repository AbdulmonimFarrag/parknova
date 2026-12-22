/* ParkNova campus: a game-like, real-time 3D model of the campus and its four parking zones.
   Every zone is built from its real number of spaces; each occupied space has a parked car and every
   space has a status light. You can fly around freely; choosing a zone flies the camera to a view
   composed like that zone's reference artwork. */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const rng = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };

/* zones laid out like the campus artwork: P1 top left, P2 right, P3 bottom left, P4 bottom right */
const ZONES = {
  P1: { c: [-80, -40], rows: 4, icon: "cap", name: "Students Zone", sign: ["Students Zone", "(P1)"] },
  P2: { c: [62, -38], rows: 4, icon: "users", name: "Faculty Zone", sign: ["Faculty Zone", "(P2)"] },
  P3: { c: [-60, 36], rows: 2, icon: "users", name: "Visitors Zone", sign: ["Visitors Zone", "(P3)"] },
  P4: { c: [58, 38], rows: 2, icon: "wheel", name: "Accessible Parking", sign: ["P4", "Accessible Parking Zone"], acc: true },
};
const ICONS = {
  cap: "M2 9.5 12 5l10 4.5-10 4.5zM6 11.3V16c2 1.8 4 2.5 6 2.5s4-.7 6-2.5v-4.7M22 9.5v5",
  users: "M15 7.5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M7.8 9a2.3 2.3 0 1 1-4.6 0 2.3 2.3 0 1 1 4.6 0M20.8 9a2.3 2.3 0 1 1-4.6 0 2.3 2.3 0 1 1 4.6 0M6.5 20c0-3.3 2.5-6 5.5-6s5.5 2.7 5.5 6M1.5 19c0-2.5 1.7-4.5 4-4.7M22.5 19c0-2.5-1.7-4.5-4-4.7",
  wheel: "M12.8 4a1.8 1.8 0 1 1-3.6 0 1.8 1.8 0 1 1 3.6 0M11 7v6h6l2.5 5M11 10h5M8.5 10.5a6 6 0 1 0 7.3 8.2",
};
const BAY = { w: 2.6, d: 5.2, accW: 3.6, hatch: 1.6, aisle: 7, island: 2.6, edge: 1.4, end: 4.5 };

/* ---------- canvas textures ---------- */
let ANISO = 8;
function canvasTex(w, h, draw, { srgb = true, repeat = null } = {}) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
const noise = (base, spread, size, seed, repeat) => canvasTex(size, size, (g, w, h) => {
  const r = rng(seed), im = g.createImageData(w, h);
  for (let i = 0; i < w * h; i++) { const n = (r() - .5) * spread, o = i * 4; im.data[o] = base[0] + n; im.data[o + 1] = base[1] + n; im.data[o + 2] = base[2] + n; im.data[o + 3] = 255; }
  g.putImageData(im, 0, 0);
}, { repeat });
const glowTex = () => canvasTex(128, 128, (g, w) => {
  const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(.3, "rgba(255,255,255,.45)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, w);
});
function iconPath(g, name, x, y, s, color, lw = 1.8) { g.save(); g.translate(x, y); g.scale(s / 24, s / 24); g.strokeStyle = color; g.lineWidth = lw; g.lineCap = "round"; g.lineJoin = "round"; g.stroke(new Path2D(ICONS[name])); g.restore(); }
function windowsTex(cols, rows, seed, lit = .7, w = 1024, h = 512) {
  return canvasTex(w, h, (g) => {
    const r = rng(seed), bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, "#1c2431"); bg.addColorStop(1, "#0e131a"); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    const cw = w / cols, rh = h / rows;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      if (r() < lit) { const k = .55 + r() * .45, gr = g.createLinearGradient(0, y * rh, 0, (y + 1) * rh); gr.addColorStop(0, `rgba(255,218,166,${k})`); gr.addColorStop(1, `rgba(255,186,112,${k * .85})`); g.fillStyle = gr; }
      else g.fillStyle = `rgba(${120 + r() * 30 | 0},${104 + r() * 20 | 0},${84 + r() * 18 | 0},${.2 + r() * .12})`;
      g.fillRect(x * cw + 2, y * rh + 3, cw - 4, rh - 6);
    }
    g.fillStyle = "rgba(16,19,24,.95)"; for (let x = 0; x <= cols; x++) g.fillRect(x * cw - 2, 0, 4, h); for (let y = 0; y <= rows; y++) g.fillRect(0, y * rh - 3, w, 6);
  });
}
function signTex(lines, icon, { w = 1024, h = 300, aspect = 0 } = {}) {
  if (aspect) { h = 300; w = Math.min(2048, Math.round(h * aspect)); }
  return canvasTex(w, h, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#1d232c"); gr.addColorStop(1, "#11151b"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(236,244,255,.9)"; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12);
    g.shadowColor = "rgba(150,210,255,.95)"; g.shadowBlur = 22;
    let x = w / 2, room = w - 60;
    if (icon) { const s = h * .56; iconPath(g, icon, h * .2, h / 2 - s / 2, s, "#bfe4ff", 1.8); x = (h * .2 + s + w) / 2; room = w - (h * .2 + s) - 40; }
    g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
    const fit = (t, size) => { g.font = `700 ${size}px Manrope, Arial`; const k = Math.min(1, room / g.measureText(t).width); g.font = `700 ${Math.floor(size * k)}px Manrope, Arial`; };
    if (lines.length > 1) { fit(lines[0], h * .3); g.fillText(lines[0], x, h * .36); fit(lines[1], h * .24); g.fillText(lines[1], x, h * .7); }
    else { fit(lines[0], h * .42); g.fillText(lines[0], x, h / 2); }
  });
}

/* ---------- materials ---------- */
const M = {};
function materials() {
  M.grass = new THREE.MeshStandardMaterial({ color: 0x22362a, roughness: .96, map: noise([64, 90, 62], 46, 256, 11, [140, 140]) });
  M.asphalt = new THREE.MeshStandardMaterial({ color: 0x2f3338, roughness: .42, metalness: .04, map: noise([120, 122, 128], 38, 256, 7, [60, 60]) });
  M.paving = new THREE.MeshStandardMaterial({ color: 0x777a7f, roughness: .62, map: canvasTex(256, 256, (g, w) => { g.fillStyle = "#94979b"; g.fillRect(0, 0, w, w); g.strokeStyle = "#74787d"; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, w); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } }, { repeat: [40, 40] }) });
  M.curb = new THREE.MeshStandardMaterial({ color: 0xaeb1b5, roughness: .55 });
  M.stone = new THREE.MeshStandardMaterial({ color: 0x5a5f66, roughness: .5, metalness: .12 });
  M.stoneLight = new THREE.MeshStandardMaterial({ color: 0x8b9097, roughness: .45, metalness: .1 });
  M.dark = new THREE.MeshStandardMaterial({ color: 0x22262c, roughness: .38, metalness: .35 });
  M.metal = new THREE.MeshStandardMaterial({ color: 0xb4bcc5, roughness: .2, metalness: .95 });
  M.darkMetal = new THREE.MeshStandardMaterial({ color: 0x1f2328, roughness: .3, metalness: .8 });
  M.line = new THREE.MeshBasicMaterial({ color: 0xdfe4ea });
  M.led = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.35, 2.6) });
  M.lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.35, 1.5) });
  M.lobby = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.85, 1.2) });
  M.leaf = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .82 });
  M.hedge = new THREE.MeshStandardMaterial({ color: 0x2d5230, roughness: .85 });
  M.bark = new THREE.MeshStandardMaterial({ color: 0x3e3129, roughness: .9 });
  M.glass = new THREE.MeshPhysicalMaterial({ color: 0x0b1118, roughness: .04, metalness: .95, envMapIntensity: 1.4 });
  M.rubber = new THREE.MeshStandardMaterial({ color: 0x0d0e10, roughness: .85 });
  M.rim = new THREE.MeshStandardMaterial({ color: 0xc8ced6, roughness: .2, metalness: .95 });
  M.head = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 3.2, 3) });
  M.tail = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, .12, .08) });
  M.paint = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: .6, roughness: .28, clearcoat: 1, clearcoatRoughness: .06 });
  M.person = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .7 });
  M.skin = new THREE.MeshStandardMaterial({ color: 0xc89f82, roughness: .6 });
  M.light = new THREE.MeshBasicMaterial({ color: 0xffffff });
  M.glow = glowTex();
}
const glowMat = (color, opacity) => new THREE.MeshBasicMaterial({ map: M.glow, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending });

/* ---------- geometry helpers ---------- */
function box(w, h, d, mat, x, y, z, parent, shadow = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
}
function flat(w, d, mat, x, y, z, parent, rot = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.set(-Math.PI / 2, 0, rot); m.position.set(x, y, z); m.receiveShadow = true; parent.add(m); return m;
}
function rrect(w, d, r, x = 0, y = 0) {
  const s = new THREE.Shape(), x0 = x - w / 2, y0 = y - d / 2;
  s.moveTo(x0 + r, y0); s.lineTo(x0 + w - r, y0); s.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r); s.lineTo(x0 + w, y0 + d - r);
  s.quadraticCurveTo(x0 + w, y0 + d, x0 + w - r, y0 + d); s.lineTo(x0 + r, y0 + d); s.quadraticCurveTo(x0, y0 + d, x0, y0 + d - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0); return s;
}
function tubeAround(shape, y, r, mat, parent) {
  const pts = shape.getPoints(36).map((p) => V(p.x, y, -p.y));
  const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 400, r, 6, true), mat); parent.add(m); return m;
}
function crownGeo() {
  const g = new THREE.SphereGeometry(1.8, 28, 20), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 2.1) * Math.cos(v.y * 1.7) * Math.sin(v.z * 2.3) * .2 + Math.sin(v.x * 4.7 + v.z * 3.1) * .07; v.multiplyScalar(1 + n); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}

/* ---------- vehicles: sedan and SUV bodies from side profiles ---------- */
const CAR = {};
const PAINTS = [0xeceff2, 0xb8bec5, 0x6b7077, 0x16181c, 0x8c1b21, 0x24426f, 0xd9d3c4, 0x3e434a, 0xf5f5f2, 0x9fa5ac, 0x2f4a3a, 0x5a2a1e];
function profileGeo(pts, width, bevel = .08) {
  const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (const [x, y] of pts.slice(1)) s.lineTo(x, y); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: width - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 8 });
  g.translate(0, 0, -(width - bevel * 2) / 2); g.rotateY(Math.PI / 2); g.computeVertexNormals(); return g;
}
function carGeoms() {
  // x runs nose to tail before the turn; after rotateY the car points along -z
  CAR.sedan = profileGeo([[-2.3, .32], [2.3, .32], [2.34, .62], [2.12, .78], [1.2, .86], [.62, 1.3], [-.85, 1.33], [-1.55, .92], [-2.25, .84], [-2.36, .6]], 1.86);
  CAR.suv = profileGeo([[-2.35, .38], [2.35, .38], [2.4, .78], [2.2, .96], [1.45, 1.02], [1.0, 1.62], [-1.9, 1.66], [-2.3, 1.2], [-2.4, .8]], 1.94);
  CAR.sedanGlass = profileGeo([[1.08, .86], [.6, 1.26], [-.82, 1.29], [-1.45, .93]], 1.7, .02);
  CAR.suvGlass = profileGeo([[1.35, 1.02], [.98, 1.56], [-1.85, 1.6], [-2.2, 1.18], [-2.2, 1.02]], 1.98, .02);
  CAR.wheel = new THREE.CylinderGeometry(.36, .36, .26, 22); CAR.wheel.rotateZ(Math.PI / 2);
  CAR.hub = new THREE.CylinderGeometry(.22, .22, .28, 14); CAR.hub.rotateZ(Math.PI / 2);
  CAR.lamp = new THREE.BoxGeometry(.46, .1, .08); CAR.tail = new THREE.BoxGeometry(1.6, .08, .06);
}
const WHEELS = [[-.84, -1.42], [.84, -1.42], [-.84, 1.45], [.84, 1.45]];
function makeCar(color, suv = false) {
  const g = new THREE.Group(), add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  const paint = M.paint.clone(); paint.color.set(color);
  add(suv ? CAR.suv : CAR.sedan, paint, 0, 0, 0); add(suv ? CAR.suvGlass : CAR.sedanGlass, M.glass, 0, 0, 0);
  for (const [x, z] of WHEELS) { add(CAR.wheel, M.rubber, x, .36, z); add(CAR.hub, M.rim, x, .36, z); }
  add(CAR.lamp, M.head, -.6, .66, -2.32); add(CAR.lamp, M.head, .6, .66, -2.32); add(CAR.tail, M.tail, 0, .74, 2.34);
  const beam = flat(3.4, 9, glowMat(0xfff2d6, .26), 0, .06, -6.5, g); beam.receiveShadow = false; g.userData.beam = beam;
  return g;
}

/* ---------- the campus ---------- */
function buildGround(scene) {
  const ground = flat(1200, 1200, M.grass, 0, 0, 0, scene);
  // roundabout and spokes
  const ring = new THREE.Mesh(new THREE.RingGeometry(9, 18.5, 120), M.asphalt); ring.rotation.x = -Math.PI / 2; ring.position.y = .03; ring.receiveShadow = true; scene.add(ring);
  for (const r of [18.6, 8.9]) { const c = new THREE.Mesh(new THREE.TorusGeometry(r, .18, 8, 160), M.curb); c.rotation.x = Math.PI / 2; c.position.y = .12; scene.add(c); }
  const dash = new THREE.Mesh(new THREE.RingGeometry(13.6, 13.8, 160), M.line); dash.rotation.x = -Math.PI / 2; dash.position.y = .045; scene.add(dash);
  flat(11, 180, M.asphalt, 0, .025, 105, scene);             // south avenue through the gate
  flat(11, 44, M.asphalt, 0, .025, -38, scene);              // north to the main building
  flat(240, 11, M.asphalt, -138, .025, 0, scene);            // west road
  flat(240, 11, M.asphalt, 138, .025, 0, scene);             // east road
  for (let z = 20; z < 200; z += 5) flat(.18, 2.6, M.line, 0, .05, z, scene);
  for (let x = 20; x < 255; x += 5) { flat(2.6, .18, M.line, -x, .05, 0, scene); flat(2.6, .18, M.line, x, .05, 0, scene); }
  const cr = (w, d, x, z) => box(w, .22, d, M.curb, x, .11, z, scene, false);
  cr(.4, 180, -5.6, 105); cr(.4, 180, 5.6, 105); cr(.4, 40, -5.6, -38); cr(.4, 40, 5.6, -38);
  cr(240, .4, -138, -5.6); cr(240, .4, -138, 5.6); cr(240, .4, 138, -5.6); cr(240, .4, 138, 5.6);
  // sidewalks along the avenue and the roads
  for (const sx of [-1, 1]) { flat(3, 180, M.paving, sx * 7.4, .04, 105, scene); flat(240, 3, M.paving, sx * 138, .04, -7.4, scene); flat(240, 3, M.paving, sx * 138, .04, 7.4, scene); }
  // plaza with steps before the main building
  flat(70, 22, M.paving, 0, .05, -70, scene);
  for (let i = 0; i < 5; i++) box(30 - i * 1.6, .24, 1.2, M.stoneLight, 0, .12 + i * .24, -79.6 - i * 1.2, scene, false);
  const arrow = new THREE.Shape(); arrow.moveTo(0, 2); arrow.lineTo(1, .4); arrow.lineTo(.35, .4); arrow.lineTo(.35, -1.8); arrow.lineTo(-.35, -1.8); arrow.lineTo(-.35, .4); arrow.lineTo(-1, .4); arrow.closePath();
  const ag = new THREE.ShapeGeometry(arrow);
  for (const [x, z, r] of [[2.8, 46, 0], [-2.8, 54, Math.PI], [2.8, 26, 0], [-2.8, 30, Math.PI]]) { const m = new THREE.Mesh(ag, M.line); m.rotation.set(-Math.PI / 2, 0, r); m.position.set(x, .055, z); scene.add(m); }
  return ground;
}
function buildIsland(scene, logoImg) {
  const isl = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 9, .5, 120), M.stone); isl.position.y = .25; isl.receiveShadow = true; scene.add(isl);
  const plant = new THREE.Mesh(new THREE.TorusGeometry(7.8, .7, 12, 120), M.hedge); plant.rotation.x = Math.PI / 2; plant.position.y = .6; plant.scale.z = .5; scene.add(plant);
  const led = new THREE.Mesh(new THREE.TorusGeometry(8.85, .06, 6, 220), M.led); led.rotation.x = Math.PI / 2; led.position.y = .52; scene.add(led);
  for (let a = 0; a < 32; a++) box(.14, .36, .14, M.lamp, Math.cos(a / 32 * TAU) * 8.3, .7, Math.sin(a / 32 * TAU) * 8.3, scene, false);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(6, 6.2, 1.2, 120), M.dark); disc.position.y = 1.1; disc.castShadow = true; scene.add(disc);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(6.02, .08, 6, 220), M.led); rim.rotation.x = Math.PI / 2; rim.position.y = 1.71; scene.add(rim);
  const tex = canvasTex(1024, 1024, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, w * .1, w / 2, w / 2, w / 2); gr.addColorStop(0, "#272d36"); gr.addColorStop(1, "#11151a"); g.fillStyle = gr; g.beginPath(); g.arc(w / 2, w / 2, w / 2, 0, TAU); g.fill();
    if (logoImg) { const sw = logoImg.width * .3, s = w * .62 / logoImg.height; g.drawImage(logoImg, 0, 0, sw, logoImg.height, w / 2 - sw * s / 2, w / 2 - logoImg.height * s / 2, sw * s, logoImg.height * s); }
  });
  const top = new THREE.Mesh(new THREE.CircleGeometry(5.95, 120), new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .6, roughness: .3, metalness: .45 }));
  top.rotation.x = -Math.PI / 2; top.position.y = 1.71; scene.add(top);
}
function buildBuildings(scene, S) {
  const b = new THREE.Group(); scene.add(b);
  const facade = (tex, k = .85) => { const m = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: k, roughness: .1, metalness: .7 }); S.windows.push(m); return m; };
  const z0 = -98;
  // main building: tall centre block with the sign band, two glass wings
  box(30, 26, 22, M.stone, 0, 13, z0, b);
  box(30.8, .9, 22.8, M.dark, 0, 26.4, z0, b);
  box(30.8, .14, .14, M.led, 0, 26.9, z0 + 11.4, b, false);
  box(18, 5.6, .4, M.dark, 0, 21.2, z0 + 11.1, b);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(16.5, 5), new THREE.MeshBasicMaterial({ map: signTex(["UNIVERSITY", "CAMPUS"], null, { aspect: 16.5 / 5 }) })); sign.position.set(0, 21.2, z0 + 11.33); b.add(sign);
  const lobby = new THREE.Mesh(new THREE.PlaneGeometry(20, 16), facade(windowsTex(14, 8, 5, .92, 1024, 640), 1.05)); lobby.position.set(0, 9.2, z0 + 11.03); b.add(lobby);
  for (let i = 0; i <= 8; i++) box(.4, 17, .6, M.stoneLight, -10 + i * 2.5, 9.2, z0 + 11.25, b);
  for (const x of [-12.6, 12.6]) box(2.4, 26, 1.4, M.stoneLight, x, 13, z0 + 11, b);
  box(22, .7, 6, M.dark, 0, 5.2, z0 + 14, b); box(21, .08, 5.4, M.lamp, 0, 4.82, z0 + 14, b, false);
  for (const sx of [-1, 1]) {
    const x = sx * 30;
    box(30, 19, 18, M.stone, x, 9.5, z0 + 1, b);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(27, 16), facade(windowsTex(22, 10, sx > 0 ? 3 : 8, .74))); f.position.set(x, 9.3, z0 + 10.03); b.add(f);
    for (let i = 0; i <= 13; i++) box(.3, 16.4, .6, M.dark, x - 13.5 + i * 2.08, 9.3, z0 + 10.3, b);
    box(30.6, .8, 18.6, M.dark, x, 19.4, z0 + 1, b); box(30.6, .12, .12, M.led, x, 19.85, z0 + 10.3, b, false);
    const side = new THREE.Mesh(new THREE.PlaneGeometry(16, 15), facade(windowsTex(12, 9, 12 + sx, .5, 512, 512))); side.position.set(x + sx * 15.03, 9.3, z0 + 1); side.rotation.y = sx * Math.PI / 2; b.add(side);
  }
  // other campus buildings around
  for (const [x, z, w, h, d, seed, ry] of [[-110, -98, 40, 16, 16, 21, 0], [108, -96, 38, 15, 16, 31, 0], [160, -60, 30, 13, 14, 41, -.5], [-160, -62, 30, 12, 14, 51, .5], [-150, 96, 34, 12, 14, 61, .3], [150, 100, 34, 12, 14, 71, -.3]]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; b.add(g);
    box(w, h, d, M.stone, 0, h / 2, 0, g);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(w - 2, h - 3), facade(windowsTex(Math.round(w / 1.4), Math.round(h / 2.6), seed, .62, 1024, 384), .9)); f.position.set(0, h / 2, d / 2 + .03); g.add(f);
    box(w + .6, .6, d + .6, M.dark, 0, h + .25, 0, g);
  }
}
function buildGate(scene, S) {
  const g = new THREE.Group(); g.position.set(0, 0, 66); scene.add(g);
  box(30, 2, 9, M.dark, 0, 7.4, 0, g); box(30.4, .14, 9.4, M.led, 0, 6.36, 0, g, false);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(16, 2), new THREE.MeshBasicMaterial({ map: signTex(["ParkNova"], null, { aspect: 8 }) })); sign.position.set(0, 7.42, 4.53); g.add(sign);
  for (const x of [-14, 14]) box(1.4, 7, 1.6, M.stoneLight, x, 3.5, 0, g);
  for (const sx of [-1, 1]) {
    box(7, 5, 8, M.stone, sx * 19.5, 2.5, 0, g); box(7.6, .5, 8.6, M.dark, sx * 19.5, 5.25, 0, g);
    const w = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.6), M.lobby); w.position.set(sx * 19.5, 2.6, 4.03); g.add(w);
  }
  S.arms = [];
  for (const [lane, dir] of [[2.9, 1], [-2.9, -1]]) {
    box(.7, 1.6, .7, M.darkMetal, lane + dir * 3.2, .8, dir * 1.8, g);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(.46, .6), new THREE.MeshBasicMaterial({ color: new THREE.Color(.5, 1.6, 3) })); scr.position.set(lane + dir * 3.2, 1.15, dir * (1.8 + .36)); if (dir < 0) scr.rotation.y = Math.PI; g.add(scr);
    const pivot = new THREE.Group(); pivot.position.set(lane + dir * 2.8, 1.2, dir * .9); g.add(pivot);
    const stripes = canvasTex(256, 16, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? "#f3f3f3" : "#d22027"; c.fillRect(i * 32, 0, 32, h); } });
    const arm = new THREE.Mesh(new THREE.BoxGeometry(5.4, .16, .16), new THREE.MeshStandardMaterial({ map: stripes, roughness: .5, emissive: 0x330000 })); arm.position.x = -dir * 2.7; arm.castShadow = true; pivot.add(arm);
    S.arms.push({ pivot, lane, dir, open: 0 });
  }
}

/* a parking zone, built from its real spaces */
function lotLayout(code, n) {
  const z = ZONES[code], rows = z.rows, bw = z.acc ? BAY.accW + BAY.hatch : BAY.w, per = Math.ceil(n / rows);
  const W = per * bw + BAY.end * 2 + (z.acc ? BAY.hatch : 0);
  const D = rows === 4 ? BAY.edge + BAY.d * 4 + BAY.island * 2 + BAY.aisle * 2 : BAY.edge + BAY.d * 2 + BAY.island + BAY.aisle;
  const rowZ = []; let y = -D / 2 + BAY.edge;
  for (let r = 0; r < rows; r++) { rowZ.push({ z: y + BAY.d / 2, face: r % 2 === 0 ? -1 : 1 }); y += BAY.d; y += r % 2 === 0 ? BAY.island : BAY.aisle; }
  const bays = [];
  for (let r = 0; r < rows; r++) for (let i = 0; i < per && bays.length < n; i++) bays.push({ x: -W / 2 + BAY.end + (z.acc ? BAY.hatch : 0) + bw * i + (z.acc ? BAY.accW : bw) / 2, z: rowZ[r].z, face: rowZ[r].face, row: r });
  return { W, D, rows, per, bw, bays, rowZ };
}
function lotTexture(code, L, spots) {
  const z = ZONES[code], ppm = Math.min(28, 4096 / Math.max(L.W, L.D)), w = Math.round(L.W * ppm), h = Math.round(L.D * ppm);
  return canvasTex(w, h, (g) => {
    g.fillStyle = "rgba(0,0,0,0)"; g.clearRect(0, 0, w, h);
    const X = (x) => (x + L.W / 2) * ppm, Y = (y) => (y + L.D / 2) * ppm;
    g.lineWidth = Math.max(2, .12 * ppm); g.strokeStyle = "rgba(236,240,245,.92)";
    L.bays.forEach((b, i) => {
      const bw = z.acc ? BAY.accW : BAY.w, x0 = X(b.x - bw / 2), y0 = Y(b.z - BAY.d / 2), sp = spots[i];
      if (z.acc) { g.fillStyle = "rgba(34,86,170,.9)"; g.fillRect(x0, y0, bw * ppm, BAY.d * ppm); }
      else if (sp && !sp.occupied && !sp.reserved) { g.fillStyle = "rgba(48,190,112,.32)"; g.fillRect(x0, y0, bw * ppm, BAY.d * ppm); }
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0, y0 + BAY.d * ppm); g.moveTo(x0 + bw * ppm, y0); g.lineTo(x0 + bw * ppm, y0 + BAY.d * ppm);
      const back = b.face < 0 ? y0 : y0 + BAY.d * ppm; g.moveTo(x0, back); g.lineTo(x0 + bw * ppm, back); g.stroke();
      if (z.acc) { iconPath(g, "wheel", x0 + bw * ppm * .18, y0 + BAY.d * ppm * .28, bw * ppm * .64, "rgba(255,255,255,.95)", 2.2); const hx = x0 - BAY.hatch * ppm; g.save(); g.beginPath(); g.rect(hx, y0, BAY.hatch * ppm, BAY.d * ppm); g.clip(); for (let k = -10; k < 30; k++) { g.beginPath(); g.moveTo(hx, y0 + k * ppm * .7); g.lineTo(hx + BAY.hatch * ppm, y0 + k * ppm * .7 + BAY.hatch * ppm); g.stroke(); } g.restore(); g.strokeRect(hx, y0, BAY.hatch * ppm, BAY.d * ppm); }
      else if (sp && !sp.occupied && !sp.reserved) { g.fillStyle = "rgba(220,255,232,.9)"; g.font = `800 ${Math.round(BAY.w * ppm * .62)}px Manrope, Arial`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("P", x0 + bw * ppm / 2, y0 + BAY.d * ppm / 2); }
      g.fillStyle = "rgba(240,244,248,.85)"; g.font = `700 ${Math.round(.62 * ppm)}px Manrope, Arial`; g.textAlign = "center"; g.fillText(String(sp ? sp.number : i + 1).padStart(2, "0"), x0 + bw * ppm / 2, b.face < 0 ? y0 + BAY.d * ppm - .5 * ppm : y0 + .7 * ppm);
    });
    // aisle arrows
    g.fillStyle = "rgba(236,240,245,.85)";
    L.rowZ.forEach((r, i) => { if (i % 2 === 1 && i < L.rows) { const ay = Y(r.z + BAY.d / 2 + BAY.aisle / 2); for (let x = -L.W / 2 + 10; x < L.W / 2 - 6; x += 16) { const ax = X(x); g.beginPath(); g.moveTo(ax + ppm * 1.2, ay); g.lineTo(ax - ppm * .2, ay - ppm * .7); g.lineTo(ax - ppm * .2, ay + ppm * .7); g.fill(); g.fillRect(ax - ppm * 1.6, ay - ppm * .22, ppm * 1.5, ppm * .44); } } });
  });
}
function buildLot(code, lot, S) {
  const z = ZONES[code], spots = lot ? lot.spots : [], L = lotLayout(code, Math.max(spots.length, 1)), r = rng(code.charCodeAt(1) * 131);
  const g = new THREE.Group(); g.position.set(z.c[0], 0, z.c[1]);
  const pad = new THREE.Mesh(new THREE.ExtrudeGeometry(rrect(L.W, L.D, 4), { depth: .12, bevelEnabled: true, bevelSize: .1, bevelThickness: .05, bevelSegments: 2, curveSegments: 12 }), M.asphalt);
  pad.rotation.x = -Math.PI / 2; pad.position.y = .02; pad.receiveShadow = true; g.add(pad);
  const ring = rrect(L.W + 6, L.D + 6, 6.5); ring.holes.push(rrect(L.W + .4, L.D + .4, 4.1));
  const walk = new THREE.Mesh(new THREE.ShapeGeometry(ring, 18), M.paving); walk.rotation.x = -Math.PI / 2; walk.position.y = .07; walk.receiveShadow = true; g.add(walk);
  const outline = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.75, 2) });
  tubeAround(rrect(L.W + .6, L.D + .6, 4.3), .26, .08, outline, g); tubeAround(rrect(L.W + .6, L.D + .6, 4.3), .12, .22, M.curb, g).castShadow = true;
  const marks = flat(L.W, L.D, new THREE.MeshBasicMaterial({ map: lotTexture(code, L, spots), transparent: true, depthWrite: false }), 0, .215, 0, g); marks.renderOrder = 1;
  // planted islands between back-to-back rows, with lamps and trees, like the artwork
  const islands = L.rows === 4 ? [L.rowZ[0].z + BAY.d / 2 + BAY.island / 2, L.rowZ[2].z + BAY.d / 2 + BAY.island / 2] : [L.rowZ[0].z + BAY.d / 2 + BAY.island / 2];
  for (const iz of islands) {
    box(L.W - BAY.end * 2, .35, BAY.island - .4, M.hedge, 0, .3, iz, g, false);
    for (let x = -L.W / 2 + BAY.end + 3; x < L.W / 2 - BAY.end - 1; x += 9) {
      S.lotTrees.push([z.c[0] + x, z.c[1] + iz, .7]);
      box(.12, 5.2, .12, M.darkMetal, x + 4.5, 2.6, iz, g); const head = box(.9, .14, .4, M.lamp, x + 4.5, 5.2, iz, g, false); S.lampHeads.push(head);
      S.pools.push([z.c[0] + x + 4.5, z.c[1] + iz, 10]);
    }
  }
  // the zone's own building with its lit sign, behind the far rows, as in the reference views
  const sw = Math.min(L.W * .45, 34), back = -L.D / 2 - 9;
  const pav = new THREE.Group(); pav.position.set(L.W / 2 - sw / 2 - 2, 0, back); g.add(pav);
  box(sw, 10, 12, M.stone, 0, 5, 0, pav);
  const front = new THREE.Mesh(new THREE.PlaneGeometry(sw - 2, 5.2), new THREE.MeshStandardMaterial({ map: windowsTex(Math.round(sw / 1.6), 2, z.c[0] | 0, .85, 1024, 256), emissive: 0xffffff, emissiveMap: windowsTex(Math.round(sw / 1.6), 2, z.c[0] | 0, .85, 1024, 256), emissiveIntensity: .9, roughness: .1, metalness: .7 }));
  front.position.set(0, 2.9, 6.03); pav.add(front); S.windows.push(front.material);
  box(sw * .92, 3.8, .4, M.dark, 0, 7.6, 6.1, pav);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(sw * .88, 3.4), new THREE.MeshBasicMaterial({ map: signTex(z.sign, z.icon, { aspect: sw * .88 / 3.4 }) })); sign.position.set(0, 7.6, 6.32); pav.add(sign);
  box(sw + .4, .5, 12.4, M.dark, 0, 10.2, 0, pav); box(sw + .4, .1, .1, M.led, 0, 10.5, 6.2, pav, false);
  S.pools.push([z.c[0] + pav.position.x, z.c[1] + back + 9, 18]);
  // parked cars on the occupied spaces, and a status light on every space
  const cars = [], lights = [];
  L.bays.forEach((b, i) => {
    const sp = spots[i]; if (!sp) return;
    lights.push({ x: z.c[0] + b.x, z: z.c[1] + b.z - b.face * (BAY.d / 2 - .35), state: sp.occupied ? 2 : sp.reserved ? 1 : 0 });
    if (sp.occupied) cars.push({ x: z.c[0] + b.x + (r() - .5) * .25, z: z.c[1] + b.z + (r() - .5) * .3, rot: b.face < 0 ? 0 : Math.PI, color: PAINTS[Math.floor(r() * PAINTS.length)], suv: r() < .3 });
  });
  const pl = new THREE.PointLight(0xf0f4ff, 60, Math.max(L.W, L.D), 2); pl.position.set(0, 12, 0); g.add(pl);
  const hit = new THREE.Mesh(new THREE.BoxGeometry(L.W + 4, 8, L.D + 4), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 4; hit.userData.code = code; g.add(hit);
  return { group: g, hit, L, cars, lights, center: V(z.c[0], 0, z.c[1]) };
}

/* instanced parked cars and space lights for all zones */
function buildFleet(S) {
  if (S.fleet) S.fleet.forEach((m) => S.scene.remove(m));
  const all = Object.values(S.lots).flatMap((l) => l.cars), sed = all.filter((c) => !c.suv), suv = all.filter((c) => c.suv);
  const d = new THREE.Object3D(), col = new THREE.Color(), meshes = [];
  const inst = (geo, mat, list, offsets, colorOf) => {
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length * offsets.length)); let k = 0;
    for (const c of list) for (const o of offsets) {
      d.position.set(c.x, .22, c.z); d.rotation.set(0, c.rot, 0); d.updateMatrix();
      const local = new THREE.Matrix4().makeTranslation(o[0], o[1], o[2]); m.setMatrixAt(k, d.matrix.clone().multiply(local));
      if (colorOf) m.setColorAt(k, col.set(colorOf(c))); k++;
    }
    m.count = list.length * offsets.length; m.castShadow = true; m.receiveShadow = true; meshes.push(m); S.scene.add(m);
  };
  inst(CAR.sedan, M.paint, sed, [[0, 0, 0]], (c) => c.color); inst(CAR.sedanGlass, M.glass, sed, [[0, 0, 0]]);
  inst(CAR.suv, M.paint, suv, [[0, 0, 0]], (c) => c.color); inst(CAR.suvGlass, M.glass, suv, [[0, 0, 0]]);
  inst(CAR.wheel, M.rubber, all, WHEELS.map(([x, z]) => [x, .36, z])); inst(CAR.hub, M.rim, all, WHEELS.map(([x, z]) => [x, .36, z]));
  const lights = Object.values(S.lots).flatMap((l) => l.lights);
  const lm = new THREE.InstancedMesh(new THREE.CylinderGeometry(.16, .16, .1, 12), M.light, Math.max(1, lights.length));
  const lc = [new THREE.Color(.3, 2.6, 1.1), new THREE.Color(2.8, 1.6, .2), new THREE.Color(2.8, .25, .2)];
  lights.forEach((p, i) => { d.position.set(p.x, .3, p.z); d.rotation.set(0, 0, 0); d.updateMatrix(); lm.setMatrixAt(i, d.matrix); lm.setColorAt(i, lc[p.state]); });
  meshes.push(lm); S.scene.add(lm);
  S.fleet = meshes;
}
function buildGreenery(S) {
  const r = rng(42), trees = [...S.lotTrees];
  const keep = [[-6, -120, 6, 200], [-260, -6, 260, 6], [-20, -20, 20, 20], [-60, -112, 60, -58]].concat(Object.values(S.lots).map((l) => [l.center.x - l.L.W / 2 - 5, l.center.z - l.L.D / 2 - 22, l.center.x + l.L.W / 2 + 5, l.center.z + l.L.D / 2 + 5]));
  const ok = (x, z) => !keep.some(([x0, z0, x1, z1]) => x > x0 && x < x1 && z > z0 && z < z1);
  for (let i = 0; i < 2600; i++) { const x = (r() - .5) * 520, z = (r() - .5) * 420; if (ok(x, z) && Math.hypot(x, z) > 24) trees.push([x, z, .8 + r() * .8]); }
  for (const sx of [-1, 1]) { for (let z = 22; z < 200; z += 8) trees.push([sx * 10.5, z, 1]); for (let x = 24; x < 250; x += 9) { trees.push([sx * x, -10.5, 1]); trees.push([sx * x, 10.5, 1]); } }
  const trunk = new THREE.CylinderGeometry(.2, .3, 2.4, 8), crown = crownGeo();
  const ci = new THREE.InstancedMesh(crown, M.leaf, trees.length), ti = new THREE.InstancedMesh(trunk, M.bark, trees.length), d = new THREE.Object3D(), col = new THREE.Color();
  trees.forEach(([x, z, s], i) => {
    d.position.set(x, 1.2 * s, z); d.rotation.set(0, r() * TAU, 0); d.scale.setScalar(s); d.updateMatrix(); ti.setMatrixAt(i, d.matrix);
    d.position.set(x, 3.8 * s, z); d.scale.set(s * (1 + r() * .3), s * (1.1 + r() * .45), s * (1 + r() * .3)); d.updateMatrix(); ci.setMatrixAt(i, d.matrix);
    col.setHSL(.26 + r() * .08, .38 + r() * .16, .14 + r() * .08); ci.setColorAt(i, col);
  });
  ci.castShadow = ti.castShadow = true; S.scene.add(ci, ti);
  // palms at the entrance and street lamps along the roads
  for (const [x, z] of [[-14, -79], [14, -79], [-24, -79], [24, -79], [-9, -60], [9, -60]]) {
    box(.26, 7, .26, M.bark, x, 3.5, z, S.scene);
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, leaf = new THREE.Mesh(new THREE.ConeGeometry(.42, 3.2, 4), M.hedge); leaf.position.set(x + Math.cos(a) * 1.1, 7.1, z + Math.sin(a) * 1.1); leaf.rotation.set(Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25); leaf.castShadow = true; S.scene.add(leaf); }
  }
  const lamps = [];
  for (let z = 26; z < 200; z += 16) lamps.push([-8.2, z], [8.2, z]);
  for (const sx of [-1, 1]) for (let x = 26; x < 250; x += 18) lamps.push([sx * x, -8.2], [sx * x, 8.2]);
  for (let a = 0; a < 12; a++) lamps.push([Math.cos(a / 12 * TAU) * 20.5, Math.sin(a / 12 * TAU) * 20.5]);
  const post = new THREE.InstancedMesh(new THREE.CylinderGeometry(.08, .12, 6, 8), M.darkMetal, lamps.length);
  const head = new THREE.InstancedMesh(new THREE.CylinderGeometry(.42, .22, .22, 14), M.lamp, lamps.length);
  lamps.forEach(([x, z], i) => { d.position.set(x, 3, z); d.rotation.set(0, 0, 0); d.scale.setScalar(1); d.updateMatrix(); post.setMatrixAt(i, d.matrix); d.position.y = 6.05; d.updateMatrix(); head.setMatrixAt(i, d.matrix); S.pools.push([x, z, 11]); });
  post.castShadow = true; S.scene.add(post, head);
  // pools of lamp light on the ground, one instanced mesh
  const pm = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), glowMat(0xffe6c0, .34), S.pools.length);
  S.pools.forEach(([x, z, s], i) => { d.position.set(x, .09, z); d.rotation.set(-Math.PI / 2, 0, 0); d.scale.set(s, s, 1); d.updateMatrix(); pm.setMatrixAt(i, d.matrix); });
  pm.renderOrder = 2; S.scene.add(pm); S.poolMesh = pm;
}

/* traffic and people */
function ringArc(from, to, R = 13.7, step = .18) { const pts = []; for (let a = from; from > to ? a > to : a < to; a += from > to ? -step : step) pts.push(V(Math.cos(a) * R, 0, Math.sin(a) * R)); pts.push(V(Math.cos(to) * R, 0, Math.sin(to) * R)); return pts; }
function routes() {
  const S90 = Math.PI / 2, list = [];
  const path = (pts) => new THREE.CatmullRomCurve3(pts, false, "catmullrom", .3);
  list.push(path([V(2.9, 0, 230), V(2.9, 0, 40), V(2.9, 0, 24), ...ringArc(S90 - .25, .2), V(24, 0, 2.9), V(260, 0, 2.9)]));                  // south → east
  list.push(path([V(2.9, 0, 230), V(2.9, 0, 26), ...ringArc(S90 - .25, -Math.PI + .2), V(-24, 0, -2.9), V(-260, 0, -2.9)]));                 // south → west
  list.push(path([V(-260, 0, 2.9), V(-24, 0, 2.9), ...ringArc(Math.PI - .2, S90 + .25), V(-2.9, 0, 26), V(-2.9, 0, 66), V(-2.9, 0, 230)]));  // west → out through the gate
  list.push(path([V(260, 0, -2.9), V(24, 0, -2.9), ...ringArc(-.2, -S90 + .25), V(2.9, 0, -26), V(2.9, 0, -56), V(-2.9, 0, -60), V(-2.9, 0, -24), ...ringArc(-S90 - .25, -Math.PI * 1.5 + .25), V(-2.9, 0, 30), V(-2.9, 0, 230)])); // east → drop-off → out
  // cars that look for a space: off the road, down the end lane, along the front aisle and back out
  for (const code of ["P1", "P3"]) {
    const z = ZONES[code], L = lotLayout(code, code === "P1" ? 120 : 40), cx = z.c[0], cz = z.c[1], ex = L.W / 2 - BAY.end / 2;
    const north = cz < 0, edge = north ? cz + L.D / 2 : cz - L.D / 2, aisle = north ? cz + L.D / 2 - BAY.aisle / 2 : cz + L.D / 2 - BAY.aisle / 2, lane = north ? -2.9 : 2.9;
    list.push(path([V(260 * (north ? 1 : -1), 0, lane), V(cx + ex + 8 * (north ? 1 : -1), 0, lane), V(cx + ex, 0, (edge + lane) / 2), V(cx + ex, 0, aisle), V(cx - ex, 0, aisle), V(cx - ex, 0, (edge + lane) / 2), V(cx - ex - 8, 0, lane), V(-260, 0, lane)]));
  }
  return list;
}
function people(S) {
  const r = rng(9), walkers = [], loops = [];
  for (const l of Object.values(S.lots)) loops.push(new THREE.CatmullRomCurve3(rrect(l.L.W + 3.6, l.L.D + 3.6, 5.5, l.center.x, -l.center.z).getPoints(24).map((p) => V(p.x, 0, -p.y)), true));
  loops.push(new THREE.CatmullRomCurve3(rrect(100, 16, 4, 0, 70).getPoints(16).map((p) => V(p.x, 0, -p.y)), true));
  for (let i = 0; i < 64; i++) walkers.push({ path: loops[i % loops.length], t: r(), v: (.9 + r() * .6) / loops[i % loops.length].getLength() * (r() < .5 ? 1 : -1), side: (r() - .5) * 1.2, phase: r() * TAU });
  const body = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.24, .9, 4, 8), M.person, walkers.length);
  const head = new THREE.InstancedMesh(new THREE.SphereGeometry(.17, 12, 10), M.skin, walkers.length);
  const shirts = [0x2a3d5c, 0x7c2a2a, 0xd8d8d8, 0x29302a, 0x6a5a3c, 0x1d1f24, 0x3f6f8f];
  const col = new THREE.Color(); walkers.forEach((w, i) => body.setColorAt(i, col.set(shirts[i % shirts.length])));
  body.castShadow = head.castShadow = true; S.scene.add(body, head);
  return { walkers, body, head };
}

/* ---------- engine ---------- */
const S = { ready: false, windows: [], lampHeads: [], pools: [], lotTrees: [] };
function overviewPose(aspect) { const k = aspect < 1.4 ? 1.45 : aspect < 1.8 ? 1.15 : 1; return { pos: V(0, 118 * k, 170 * k), tgt: V(0, 0, -12) }; }
function zonePose(code, aspect) {
  const l = S.lots[code], c = l.center, span = Math.max(l.L.W * .78, l.L.D * 1.5, 38) * (aspect < 1.5 ? 1.35 : 1);
  // camera in front and to the left, looking across the rows toward the zone's sign, like the reference views
  return { pos: V(c.x - span * .32, span * .62, c.z + l.L.D / 2 + span * .62), tgt: V(c.x + l.L.W * .06, 0, c.z - l.L.D * .12) };
}
const sky = { night: { bg: new THREE.Color(0x070b12), fog: new THREE.Color(0x0b111a), hemi: .45, sun: .75, sunCol: new THREE.Color(0xbcd0ff), lamp: 1, win: .9, bloom: .55, exp: 1.05 },
  day: { bg: new THREE.Color(0x8fb5dc), fog: new THREE.Color(0xa9c3dc), hemi: 1.15, sun: 3.1, sunCol: new THREE.Color(0xfff1d8), lamp: .08, win: .12, bloom: .18, exp: 1 } };
function setTime(k) {
  S.dayK = k; const a = sky.night, b = sky.day;
  S.scene.background.copy(a.bg).lerp(b.bg, k); S.scene.fog.color.copy(a.fog).lerp(b.fog, k); S.scene.fog.density = lerp(.0042, .0022, k);
  S.hemi.intensity = lerp(a.hemi, b.hemi, k); S.sun.intensity = lerp(a.sun, b.sun, k); S.sun.color.copy(a.sunCol).lerp(b.sunCol, k);
  S.sun.position.set(lerp(-120, 90, k), lerp(180, 220, k), lerp(110, 60, k));
  const lamp = lerp(a.lamp, b.lamp, k); M.lamp.color.setRGB(3 * lamp + .5 * (1 - lamp), 2.35 * lamp + .5 * (1 - lamp), 1.5 * lamp + .5 * (1 - lamp));
  S.poolMesh.material.opacity = .34 * lamp; S.windows.forEach((m) => (m.emissiveIntensity = lerp(a.win, b.win, k)));
  S.bloom.strength = lerp(a.bloom, b.bloom, k); S.renderer.toneMappingExposure = lerp(a.exp, b.exp, k);
  S.pointLights.forEach((p) => (p.intensity = p.userData.base * lerp(1, .1, k)));
}

function init() {
  const canvas = document.createElement("canvas");
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" }); } catch (e) { return false; }
  ANISO = renderer.capabilities.getMaxAnisotropy();
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(); scene.fog = new THREE.FogExp2(0x0b111a, .0042);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .3;
  materials(); carGeoms();
  const hemi = new THREE.HemisphereLight(0x9bb8ff, 0x0c0f14, .45); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xbcd0ff, .75); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -170, right: 170, top: 170, bottom: -170, near: 20, far: 520 }); sun.shadow.bias = -.0003; sun.shadow.normalBias = .04; scene.add(sun, sun.target);
  const pointLights = [];
  for (const [c, i, x, y, z, d] of [[0xffc98a, 900, 0, 16, -72, 90], [0xe3ecff, 260, 0, 10, 66, 60], [0xe3ecff, 160, 0, 9, 0, 45]]) { const l = new THREE.PointLight(c, i, d, 2); l.position.set(x, y, z); l.userData.base = i; scene.add(l); pointLights.push(l); }
  const cam = new THREE.PerspectiveCamera(36, 16 / 9, .5, 1600); cam.filmGauge = 35;
  const controls = new OrbitControls(cam, canvas);
  Object.assign(controls, { enableDamping: true, dampingFactor: .07, screenSpacePanning: false, minDistance: 18, maxDistance: 420, maxPolarAngle: 1.36, rotateSpeed: .55, panSpeed: .9, zoomSpeed: .9, autoRotateSpeed: .35 });
  const target = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, cam));
  let gtao = null; try { gtao = new GTAOPass(scene, cam, 16, 16); gtao.blendIntensity = .85; gtao.updateGtaoMaterial({ radius: 1.4, distanceExponent: 1.2, thickness: 1.5, scale: 1 }); composer.addPass(gtao); } catch (e) { gtao = null; }
  const bloom = new UnrealBloomPass(new THREE.Vector2(16, 16), .55, .55, .88); composer.addPass(bloom); composer.addPass(new OutputPass());
  const wrap = document.createElement("div"); wrap.className = "c3d-wrap";
  const labels = document.createElement("div"); labels.className = "c3d-labels";
  const hud = document.createElement("div"); hud.className = "c3d-hud";
  hud.innerHTML = `<button type="button" data-h="time" title="Day / Night"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg><span>Night</span></button><button type="button" data-h="reset" title="Reset view"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg></button><div class="c3d-keys">Drag: rotate · Right-drag: move · Wheel: zoom · WASD / Q E</div>`;
  wrap.append(canvas, labels, hud);
  Object.assign(S, { renderer, scene, cam, controls, composer, bloom, gtao, hemi, sun, pointLights, canvas, wrap, labels, hud, lots: {}, labelEls: {}, code: null, flight: null, hover: null, keys: new Set(), idle: performance.now(), last: performance.now(), t0: performance.now(), dayTarget: 0, dayK: 0 });
  buildGround(scene); buildBuildings(scene, S); buildGate(scene, S);
  const img = new Image(); img.onload = () => buildIsland(scene, img); img.onerror = () => buildIsland(scene, null); img.src = "img/logo-chrome.png";
  S.routes = routes(); S.traffic = [];
  for (let i = 0; i < 12; i++) { const car = makeCar(PAINTS[(i * 5) % PAINTS.length], i % 4 === 1); scene.add(car); S.traffic.push({ car, route: S.routes[i % S.routes.length], t: (i * .137) % 1, v: 10 + (i % 3) * 2.2 }); }
  events(); new ResizeObserver(resize).observe(wrap);
  S.ready = true; return true;
}
function finishWorld(lots) {
  if (S.world) return;
  buildFleet(S); buildGreenery(S); S.walk = people(S); setTime(0); S.world = true;
}
function resize() {
  const w = S.wrap.clientWidth, h = S.wrap.clientHeight; if (!w || !h) return;
  S.renderer.setSize(w, h, false); S.composer.setSize(w, h); S.bloom.resolution.set(w / 2, h / 2); if (S.gtao) S.gtao.setSize(w, h);
  S.cam.aspect = w / h; S.cam.filmOffset = S.code && w / h > 1.3 ? -5 : 0; S.cam.updateProjectionMatrix();
}
function events() {
  const ray = new THREE.Raycaster(), m = new THREE.Vector2(); let down = null;
  const pick = (e) => { const r = S.canvas.getBoundingClientRect(); m.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(m, S.cam); const h = ray.intersectObjects(Object.values(S.lots).map((l) => l.hit), false)[0]; return h ? h.object.userData.code : null; };
  S.canvas.addEventListener("pointermove", (e) => { if (!S.code && !S.flight) setHover(pick(e)); });
  S.canvas.addEventListener("pointerleave", () => setHover(null));
  S.canvas.addEventListener("pointerdown", (e) => { down = [e.clientX, e.clientY]; S.idle = performance.now(); S.controls.autoRotate = false; });
  S.canvas.addEventListener("pointerup", (e) => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6 && !S.code && !S.flight) { const c = pick(e); if (c && S.onZone) S.onZone(c); } });
  S.canvas.addEventListener("wheel", () => { S.idle = performance.now(); S.controls.autoRotate = false; }, { passive: true });
  S.canvas.tabIndex = 0;
  addEventListener("keydown", (e) => { if (!S.wrap.isConnected || e.target.closest && e.target.closest("input,textarea,select")) return; const k = e.key.toLowerCase(); if ("wasdqe".includes(k) && k.length === 1 || k.startsWith("arrow")) { S.keys.add(k); S.idle = performance.now(); S.controls.autoRotate = false; if (k.startsWith("arrow")) e.preventDefault(); } });
  addEventListener("keyup", (e) => S.keys.delete(e.key.toLowerCase()));
  S.hud.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.h === "time") { S.dayTarget = S.dayTarget ? 0 : 1; b.querySelector("span").textContent = S.dayTarget ? "Day" : "Night"; } if (b.dataset.h === "reset") flyTo(S.code ? zonePose(S.code, S.cam.aspect) : overviewPose(S.cam.aspect), 1800); });
}
function setHover(code) {
  if (S.hover === code) return; S.hover = code; S.canvas.style.cursor = code ? "pointer" : "";
  Object.entries(S.labelEls).forEach(([c, el]) => el.classList.toggle("hot", c === code)); if (S.onHover) S.onHover(code);
}
function syncLots(lots) {
  let changed = false;
  for (const code of Object.keys(ZONES)) {
    const lot = lots.find((l) => l.code === code);
    const sig = lot ? JSON.stringify(lot.spots.map((s) => [s.number, s.occupied ? 1 : 0, s.reserved ? 1 : 0])) : "none";
    const cur = S.lots[code];
    if (cur && cur.sig === sig) { cur.data = lot; }
    else { if (cur) S.scene.remove(cur.group); const L = buildLot(code, lot, S); L.sig = sig; L.data = lot; S.lots[code] = L; S.scene.add(L.group); changed = true; }
    if (!lot) continue;
    let el = S.labelEls[code];
    if (!el) {
      el = document.createElement("button"); el.type = "button"; el.className = "c3l"; el.dataset.code = code;
      el.addEventListener("click", () => !S.code && !S.flight && S.onZone && S.onZone(code));
      el.addEventListener("pointerenter", () => setHover(code)); el.addEventListener("pointerleave", () => setHover(null));
      S.labels.appendChild(el); S.labelEls[code] = el;
    }
    const html = `<span class="c3l-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${ICONS[ZONES[code].icon]}"/></svg></span><span class="c3l-t"><b>${lot.title}</b><small>(${code})</small></span><em class="c3l-chip ${lot.available ? "" : "full"}">${lot.available ? `${lot.available} ${lot.freeWord}` : lot.fullWord}</em>`;
    if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; }
  }
  if (changed && S.world) buildFleet(S);
}
const tmp = new THREE.Vector3();
function placeLabels() {
  const show = !S.code && !S.flight; S.labels.classList.toggle("off", !show); if (!show) return;
  const w = S.wrap.clientWidth, h = S.wrap.clientHeight;
  for (const [code, el] of Object.entries(S.labelEls)) {
    const l = S.lots[code]; tmp.set(l.center.x, 9, l.center.z - l.L.D / 2 - 3).project(S.cam);
    const vis = tmp.z < 1 && Math.abs(tmp.x) < 1.2 && Math.abs(tmp.y) < 1.2; el.style.visibility = vis ? "" : "hidden";
    el.style.transform = `translate(${((tmp.x + 1) / 2 * w).toFixed(1)}px,${((1 - tmp.y) / 2 * h).toFixed(1)}px) translate(-50%,-100%)`;
  }
}
/* cinematic flight: an arc that lifts up and banks, target easing ahead of the camera */
function flyTo(pose, dur = 2600, done) {
  const from = { pos: S.cam.position.clone(), tgt: S.controls.target.clone(), film: S.cam.filmOffset };
  const to = { pos: pose.pos.clone(), tgt: pose.tgt.clone(), film: S.code && S.cam.aspect > 1.3 ? -5 : 0 };
  const lift = from.pos.clone().lerp(to.pos, .5); lift.y += Math.max(18, from.pos.distanceTo(to.pos) * .22);
  S.controls.enabled = false; S.controls.autoRotate = false;
  S.flight = { from, to, lift, t0: performance.now(), dur, done, side: Math.sign((to.pos.x - from.pos.x) || 1) };
}
function stepFlight(now) {
  const f = S.flight, k = Math.min((now - f.t0) / f.dur, 1), e = ease(k), u = 1 - e, a = f.from.pos, b = f.lift, c = f.to.pos;
  S.cam.position.set(u * u * a.x + 2 * u * e * b.x + e * e * c.x, u * u * a.y + 2 * u * e * b.y + e * e * c.y, u * u * a.z + 2 * u * e * b.z + e * e * c.z);
  const et = 1 - Math.pow(1 - Math.min(1, k * 1.15), 3);
  S.controls.target.lerpVectors(f.from.tgt, f.to.tgt, et);
  S.cam.filmOffset = lerp(f.from.film, f.to.film, e); S.cam.updateProjectionMatrix();
  S.cam.lookAt(S.controls.target); S.cam.rotateZ(Math.sin(Math.PI * k) * .05 * f.side);
  if (k >= 1) { S.flight = null; S.cam.position.copy(c); S.controls.target.copy(f.to.tgt); S.cam.up.set(0, 1, 0); S.controls.enabled = true; S.controls.update(); limits(); S.idle = performance.now(); if (f.done) f.done(); }
}
function limits() { const c = S.controls; if (S.code) { c.minDistance = 14; c.maxDistance = 160; } else { c.minDistance = 18; c.maxDistance = 420; } }
function keyMove(dt) {
  if (!S.keys.size || S.flight) return;
  const fwd = new THREE.Vector3(); S.cam.getWorldDirection(fwd); fwd.y = 0; fwd.normalize(); const right = new THREE.Vector3().crossVectors(fwd, S.cam.up).normalize();
  const sp = Math.max(18, S.cam.position.distanceTo(S.controls.target) * .9) * dt, mv = new THREE.Vector3();
  if (S.keys.has("w") || S.keys.has("arrowup")) mv.add(fwd); if (S.keys.has("s") || S.keys.has("arrowdown")) mv.sub(fwd);
  if (S.keys.has("d") || S.keys.has("arrowright")) mv.add(right); if (S.keys.has("a") || S.keys.has("arrowleft")) mv.sub(right);
  if (mv.lengthSq()) { mv.normalize().multiplyScalar(sp); S.cam.position.add(mv); S.controls.target.add(mv); }
  const rot = (S.keys.has("q") ? 1 : 0) - (S.keys.has("e") ? 1 : 0);
  if (rot) { const off = S.cam.position.clone().sub(S.controls.target).applyAxisAngle(V(0, 1, 0), rot * dt * 1.2); S.cam.position.copy(S.controls.target).add(off); }
}
const dO = new THREE.Object3D();
function animate(now, dt) {
  // traffic, barriers that lift for cars, people walking
  for (const v of S.traffic) {
    v.t = (v.t + dt * v.v / v.route.getLength()) % 1;
    const p = v.route.getPointAt(v.t), q = v.route.getPointAt(Math.min(v.t + .002, .9999));
    v.car.position.set(p.x, .22, p.z); v.car.lookAt(q.x, .22, q.z); v.car.rotateY(Math.PI);
    v.car.userData.beam.material.opacity = .26 * (1 - S.dayK);
  }
  for (const arm of S.arms) {
    const near = S.traffic.some((v) => Math.abs(v.car.position.x - arm.lane) < 2.2 && Math.abs(v.car.position.z - 66) < 14);
    arm.open += ((near ? 1 : 0) - arm.open) * Math.min(dt * 3.5, 1); arm.pivot.rotation.z = -arm.dir * arm.open * 1.35;
  }
  const W = S.walk;
  if (W) W.walkers.forEach((w, i) => {
    w.t = (w.t + dt * w.v + 1) % 1; const p = w.path.getPointAt(w.t), q = w.path.getPointAt((w.t + .004) % 1), bob = Math.abs(Math.sin(now / 260 + w.phase)) * .06;
    const ang = Math.atan2(q.x - p.x, q.z - p.z), ox = Math.cos(ang) * w.side, oz = -Math.sin(ang) * w.side;
    dO.position.set(p.x + ox, .8 + bob, p.z + oz); dO.rotation.set(0, ang, Math.sin(now / 260 + w.phase) * .04); dO.updateMatrix(); W.body.setMatrixAt(i, dO.matrix);
    dO.position.y = 1.62 + bob; dO.updateMatrix(); W.head.setMatrixAt(i, dO.matrix);
  });
  if (W) { W.body.instanceMatrix.needsUpdate = true; W.head.instanceMatrix.needsUpdate = true; }
  if (Math.abs(S.dayTarget - S.dayK) > .001) setTime(S.dayK + (S.dayTarget - S.dayK) * Math.min(dt * 1.4, 1));
}
function loop() {
  if (!S.wrap.isConnected) { S.running = false; return; }
  const now = performance.now(), dt = Math.min((now - S.last) / 1000, .05); S.last = now;
  if (S.flight) stepFlight(now);
  else { keyMove(dt); if (!S.code && now - S.idle > 14000 && !S.keys.size) S.controls.autoRotate = true; S.controls.update(); }
  animate(now, dt); placeLabels(); S.composer.render(); requestAnimationFrame(loop);
}

window.Campus3D = {
  supported: true,
  mount(host, opts = {}) {
    if (!S.ready && !init()) { this.supported = false; host.classList.add("c3d-fail"); return false; }
    S.onZone = opts.onZone; S.onHover = opts.onHover;
    if (opts.lots) syncLots(opts.lots);
    finishWorld();
    if (S.wrap.parentNode !== host) host.appendChild(S.wrap);
    host.classList.add("c3d-on"); S.wrap.classList.add("c3d-ready");
    resize();
    const want = opts.code || null;
    if (!S.flight && (want !== S.code || !S.posed)) {
      const first = !S.posed; S.code = want; S.posed = true; limits();
      const pose = want ? zonePose(want, S.cam.aspect) : overviewPose(S.cam.aspect);
      if (first && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        // opening shot: start high above the campus and swoop down
        S.cam.position.set(pose.pos.x - 160, pose.pos.y + 220, pose.pos.z + 260); S.controls.target.copy(pose.tgt); S.cam.lookAt(pose.tgt); flyTo(pose, 3600);
      } else { S.cam.position.copy(pose.pos); S.controls.target.copy(pose.tgt); S.cam.filmOffset = want && S.cam.aspect > 1.3 ? -5 : 0; S.cam.updateProjectionMatrix(); S.controls.update(); }
    }
    if (!S.running) { S.running = true; S.last = performance.now(); requestAnimationFrame(loop); }
    return true;
  },
  update(lots) { if (S.ready) syncLots(lots); },
  fly(code) {
    return new Promise((done) => {
      S.code = code; setHover(null); limits();
      const pose = code ? zonePose(code, S.cam.aspect) : overviewPose(S.cam.aspect);
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) { S.cam.position.copy(pose.pos); S.controls.target.copy(pose.tgt); S.controls.update(); return done(); }
      flyTo(pose, code ? 3000 : 2600, done);
    });
  },
  get busy() { return !!S.flight; },
};
if (location.search.includes("debug3d")) window.__c3d = { S, V };
window.dispatchEvent(new Event("campus3d-ready"));
