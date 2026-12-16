import * as THREE from 'three';
import { initTerminal } from './terminal.js';
import { initI18n } from './i18n.js';

/* ---------- helpers ---------- */
const $ = (s) => document.querySelector(s);
const rand = (a, b) => a + Math.random() * (b - a);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = matchMedia('(max-width: 820px)').matches;

const COL = {
  safe: new THREE.Color(0x1d8f68),
  vuln: new THREE.Color(0xff3d5a),
  patched: new THREE.Color(0x3dffa0),
  line: 0x1fbf86,
};

/* ---------- terminal log ---------- */
const termOut = $('#term-out');
function log(msg, cls = '') {
  const d = document.createElement('div');
  d.textContent = msg;
  if (cls) d.className = cls;
  termOut.appendChild(d);
  while (termOut.children.length > 6) termOut.firstChild.remove();
}

/* ---------- renderer / scene ---------- */
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
const weak = (navigator.hardwareConcurrency || 4) <= 4 || (navigator.deviceMemory || 8) <= 4;
renderer.setPixelRatio(Math.min(devicePixelRatio, weak ? 1 : 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.setClearColor(0x03070a);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x03070a, 0.028);

const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 200);
camera.position.set(0, 0, 18);

/* ---------- network graph ---------- */
const NODES = isMobile || weak ? 70 : 110;
const R = 9;
const nodePos = [];
for (let i = 0; i < NODES; i++) {
  // points in a sphere shell with some thickness
  const u = Math.random(), v = Math.random();
  const th = 2 * Math.PI * u, ph = Math.acos(2 * v - 1);
  const r = R * (0.35 + 0.65 * Math.cbrt(Math.random()));
  nodePos.push(new THREE.Vector3(r * Math.sin(ph) * Math.cos(th), r * Math.sin(ph) * Math.sin(th) * 0.8, r * Math.cos(ph)));
}

const network = new THREE.Group();
scene.add(network);

// nodes
const nodeGeo = new THREE.OctahedronGeometry(0.22, 0);
const nodeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
const nodes = new THREE.InstancedMesh(nodeGeo, nodeMat, NODES);
const state = new Array(NODES).fill('safe'); // safe | vuln | patched
const dummy = new THREE.Object3D();
const baseScale = new Array(NODES).fill(1);
nodePos.forEach((p, i) => {
  dummy.position.copy(p);
  dummy.updateMatrix();
  nodes.setMatrixAt(i, dummy.matrix);
  nodes.setColorAt(i, COL.safe);
});
nodes.instanceColor.needsUpdate = true;
network.add(nodes);

// edges (connect near neighbours)
const edges = [];
const linePts = [];
for (let i = 0; i < NODES; i++) {
  const near = nodePos
    .map((p, j) => [j, p.distanceTo(nodePos[i])])
    .filter(([j, d]) => j !== i && d < 4.6)
    .sort((a, b) => a[1] - b[1])
    .slice(0, 3);
  near.forEach(([j]) => {
    if (!edges.some(([a, b]) => (a === i && b === j) || (a === j && b === i))) {
      edges.push([i, j]);
      linePts.push(nodePos[i], nodePos[j]);
    }
  });
}
const lineGeo = new THREE.BufferGeometry().setFromPoints(linePts);
const lines = new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({ color: COL.line, transparent: true, opacity: 0.28 }));
network.add(lines);

// data packets travelling along edges
const PACKETS = 46;
const packets = Array.from({ length: PACKETS }, () => ({ e: Math.floor(Math.random() * edges.length), t: Math.random(), s: rand(0.15, 0.5) }));
const pktGeo = new THREE.BufferGeometry();
pktGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PACKETS * 3), 3));
const pkts = new THREE.Points(pktGeo, new THREE.PointsMaterial({ color: 0x35d6ff, size: 0.28, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending }));
network.add(pkts);

// core: wireframe "target"
const core = new THREE.Group();
const coreMesh = new THREE.Mesh(
  new THREE.IcosahedronGeometry(2.4, 2),
  new THREE.MeshBasicMaterial({ color: 0x35d6ff, wireframe: true, transparent: true, opacity: 0.35 })
);
const coreInner = new THREE.Mesh(
  new THREE.IcosahedronGeometry(1.3, 1),
  new THREE.MeshBasicMaterial({ color: 0x3dffa0, wireframe: true, transparent: true, opacity: 0.7 })
);
const ring1 = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.012, 8, 160), new THREE.MeshBasicMaterial({ color: 0x3dffa0, transparent: true, opacity: 0.6 }));
const ring2 = new THREE.Mesh(new THREE.TorusGeometry(4.3, 0.012, 8, 160), new THREE.MeshBasicMaterial({ color: 0xff3d5a, transparent: true, opacity: 0.55 }));
ring1.rotation.x = Math.PI / 2.4;
ring2.rotation.y = Math.PI / 2.8;
core.add(coreMesh, coreInner, ring1, ring2);
network.add(core);

// DNA helix (double strand with rungs)
let shake = 0, vel = 0;
const HEL = 140;
const hp = new Float32Array(HEL * 2 * 3);
const rungPts = [];
for (let s = 0; s < 2; s++) {
  for (let i = 0; i < HEL; i++) {
    const a = i * 0.28 + s * Math.PI, y = (i / HEL - 0.5) * 16;
    hp.set([Math.cos(a) * 5.6, y, Math.sin(a) * 5.6], (s * HEL + i) * 3);
  }
}
for (let i = 0; i < HEL; i += 4) {
  const a = i * 0.28, y = (i / HEL - 0.5) * 16;
  rungPts.push(new THREE.Vector3(Math.cos(a) * 5.6, y, Math.sin(a) * 5.6), new THREE.Vector3(Math.cos(a + Math.PI) * 5.6, y, Math.sin(a + Math.PI) * 5.6));
}
const helix = new THREE.Group();
const hGeo = new THREE.BufferGeometry();
hGeo.setAttribute('position', new THREE.BufferAttribute(hp, 3));
helix.add(new THREE.Points(hGeo, new THREE.PointsMaterial({ color: 0x35d6ff, size: 0.16, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending })));
helix.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(rungPts), new THREE.LineBasicMaterial({ color: 0x35d6ff, transparent: true, opacity: 0.14 })));
network.add(helix);

// attack paths: flickering beams from every vulnerable node to the core
const atkArr = new Float32Array(NODES * 2 * 3);
const atkGeo = new THREE.BufferGeometry();
atkGeo.setAttribute('position', new THREE.BufferAttribute(atkArr, 3));
const atk = new THREE.LineSegments(atkGeo, new THREE.LineBasicMaterial({ color: 0xff3d5a, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }));
atk.frustumCulled = false;
network.add(atk);

// shockwaves when a node gets patched
const waves = [];
function shockwave(i) {
  const m = new THREE.Mesh(
    new THREE.RingGeometry(0.9, 1, 48),
    new THREE.MeshBasicMaterial({ color: 0x3dffa0, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  m.position.copy(nodePos[i]);
  m.userData.t = 0;
  network.add(m);
  waves.push(m);
}

// starfield / dust
const STARS = isMobile || weak ? 800 : 2000;
const sp = new Float32Array(STARS * 3);
for (let i = 0; i < STARS; i++) {
  const r = rand(14, 70), th = rand(0, Math.PI * 2), ph = Math.acos(rand(-1, 1));
  sp.set([r * Math.sin(ph) * Math.cos(th), r * Math.sin(ph) * Math.sin(th), r * Math.cos(ph)], i * 3);
}
const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0x7fffd0, size: 0.07, transparent: true, opacity: 0.7, depthWrite: false }));
scene.add(stars);

/* ---------- vulnerabilities ---------- */
const VULN_TYPES = ['SQLi', 'XSS', 'SSRF', 'RCE', 'IDOR', 'XXE', 'LFI', 'Auth bypass', 'Open redirect', 'Misconfig'];
function setNodeColor(i, c) { nodes.setColorAt(i, c); nodes.instanceColor.needsUpdate = true; }

function seedVulns(count) {
  const free = state.map((s, i) => (s === 'safe' ? i : -1)).filter((i) => i >= 0);
  for (let k = 0; k < count && free.length; k++) {
    const i = free.splice(Math.floor(Math.random() * free.length), 1)[0];
    state[i] = 'vuln';
    setNodeColor(i, COL.vuln);
  }
}
let patched = 0;
function updateHud() {
  $('#hud-total').textContent = NODES;
  $('#hud-patched').textContent = patched;
  $('#hud-vuln').textContent = state.filter((s) => s === 'vuln').length;
}
seedVulns(14);
updateHud();

/* ---------- raycast / interaction ---------- */
const ray = new THREE.Raycaster();
const mouse = new THREE.Vector2(9, 9);
const mouseN = { x: 0, y: 0 }; // for parallax
const cursor = $('#cursor');
let hover = -1;

function pick() {
  ray.setFromCamera(mouse, camera);
  const hit = ray.intersectObject(nodes)[0];
  return hit ? hit.instanceId : -1;
}
addEventListener('pointermove', (e) => {
  mouse.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  mouseN.x = mouse.x; mouseN.y = mouse.y;
  cursor.style.transform = `translate(${e.clientX}px,${e.clientY}px)`;
});
addEventListener('click', () => {
  const i = pick();
  if (i < 0 || state[i] !== 'vuln') return;
  state[i] = 'patched';
  patched++;
  setNodeColor(i, COL.patched);
  flash[i] = 1;
  shockwave(i);
  shake = 0.9;
  const t = VULN_TYPES[(Math.random() * VULN_TYPES.length) | 0];
  log(`[+] node-${String(i).padStart(3, '0')} ${t} validated → patched`, '');
  updateHud();
  if (!state.includes('vuln')) {
    log('[*] attack surface clean. re-scanning…', 'dim');
    setTimeout(() => { seedVulns(10); updateHud(); log('[!] new exposures detected', 'bad'); }, 2500);
  }
});
const flash = new Array(NODES).fill(0);

/* ---------- camera path driven by scroll ---------- */
const posCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 0, 20),
  new THREE.Vector3(12, 4, 11),
  new THREE.Vector3(-3, 11, 7),
  new THREE.Vector3(9, -5, -8),
  new THREE.Vector3(0, 2, 24),
]);
const lookCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-3.5, 0, 0),
  new THREE.Vector3(-2, 0, 0),
  new THREE.Vector3(3, -1, 0),
  new THREE.Vector3(-3, 1, 0),
  new THREE.Vector3(0, 0, 0),
]);
if (isMobile) { lookCurve.points.forEach((p) => (p.x = 0)); }

let scrollP = 0, smoothP = 0;
function readScroll() {
  const max = document.documentElement.scrollHeight - innerHeight;
  scrollP = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
}
addEventListener('scroll', readScroll, { passive: true });
readScroll();

/* ---------- section UI (nav + counters) ---------- */
const navLinks = [...document.querySelectorAll('#nav a')];
const io = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (!en.isIntersecting) return;
    const i = +en.target.dataset.i;
    navLinks.forEach((a) => a.classList.toggle('on', +a.dataset.i === i));
    if (en.target.id === 'about') countUp();
    if (started) {
      canvas.classList.remove('burst'); void canvas.offsetWidth; canvas.classList.add('burst');
      en.target.querySelectorAll('.kicker,h1,h2,.lead').forEach((e) => scramble(e, 1100));
    }
    const msgs = ['[*] session: /root', '[*] enumerating identity…', '[*] loading arsenal…', '[*] dumping research…', '[*] channel open'];
    log(msgs[i], 'dim');
  });
}, { threshold: 0.55 });
document.querySelectorAll('section').forEach((s) => io.observe(s));

let counted = false;
function countUp() {
  if (counted) return; counted = true;
  document.querySelectorAll('[data-count]').forEach((el) => {
    const to = +el.dataset.count; const t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / 1400);
      el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step); else el.textContent = to;
    };
    requestAnimationFrame(step);
  });
}

/* ---------- clock ---------- */
setInterval(() => { $('#clock').textContent = new Date().toTimeString().slice(0, 8); }, 1000);

/* ---------- render loop ---------- */
const clock = new THREE.Clock();
const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
const pArr = pktGeo.attributes.position.array;
const col = new THREE.Color();
let started = false;

let rainOn = !reduce;
let perfFrames = 0, perfSum = 0, perfDone = false;
function frame() {
  requestAnimationFrame(frame);
  if (document.hidden) { clock.getDelta(); return; }
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  // adaptive quality: if the first ~100 frames are slow, drop resolution and code rain
  if (!perfDone && started) {
    perfSum += dt; perfFrames++;
    if (perfFrames === 100) {
      perfDone = true;
      if (perfSum / perfFrames > 0.026) {
        renderer.setPixelRatio(1);
        renderer.setSize(innerWidth, innerHeight);
        rainOn = false;
        rc.clearRect(0, 0, rain.width, rain.height);
      }
    }
  }

  vel = Math.abs(scrollP - smoothP);
  smoothP += (scrollP - smoothP) * Math.min(1, dt * 3.2);
  shake = Math.max(0, shake - dt * 2.2);
  posCurve.getPoint(smoothP, tmpA);
  lookCurve.getPoint(smoothP, tmpB);
  camera.position.set(
    tmpA.x + mouseN.x * 1.2 + (Math.random() - 0.5) * shake,
    tmpA.y + mouseN.y * 0.8 + (Math.random() - 0.5) * shake,
    tmpA.z
  );
  camera.lookAt(tmpB);

  if (!reduce) {
    network.rotation.y = t * 0.05;
    core.rotation.y = t * 0.25 + smoothP * 6; core.rotation.x = t * 0.12;
    helix.rotation.y = t * 0.15 - smoothP * 8;
    stars.rotation.x += vel * 0.6;
    ring1.rotation.z = t * 0.4; ring2.rotation.x = t * -0.3;
    stars.rotation.y = t * 0.006;
  }
  const pulse = 1 + Math.sin(t * 2) * 0.04;
  coreInner.scale.setScalar(pulse);

  // nodes: pulse vulnerable ones, flash patched ones
  for (let i = 0; i < NODES; i++) {
    let s = 1;
    if (state[i] === 'vuln') s = 1.25 + Math.sin(t * 4 + i) * 0.35;
    if (flash[i] > 0) { s += flash[i] * 1.6; flash[i] = Math.max(0, flash[i] - dt * 2.2); }
    if (hover === i) s *= 1.5;
    dummy.position.copy(nodePos[i]);
    dummy.scale.setScalar(s);
    dummy.rotation.set(t * 0.5 + i, t * 0.3, 0);
    dummy.updateMatrix();
    nodes.setMatrixAt(i, dummy.matrix);
  }
  nodes.instanceMatrix.needsUpdate = true;

  // packets
  packets.forEach((p, k) => {
    p.t += p.s * dt;
    if (p.t >= 1) { p.t = 0; p.e = Math.floor(Math.random() * edges.length); }
    const [a, b] = edges[p.e];
    pArr[k * 3] = nodePos[a].x + (nodePos[b].x - nodePos[a].x) * p.t;
    pArr[k * 3 + 1] = nodePos[a].y + (nodePos[b].y - nodePos[a].y) * p.t;
    pArr[k * 3 + 2] = nodePos[a].z + (nodePos[b].z - nodePos[a].z) * p.t;
  });
  pktGeo.attributes.position.needsUpdate = true;

  // attack beams
  let n = 0;
  for (let i = 0; i < NODES; i++) {
    if (state[i] !== 'vuln') continue;
    atkArr.set([0, 0, 0, nodePos[i].x, nodePos[i].y, nodePos[i].z], n * 6);
    n++;
  }
  atkGeo.setDrawRange(0, n * 2);
  atkGeo.attributes.position.needsUpdate = true;
  atk.material.opacity = 0.12 + Math.random() * 0.3;

  // shockwaves
  for (let k = waves.length - 1; k >= 0; k--) {
    const w = waves[k];
    w.userData.t += dt;
    const tt = w.userData.t;
    w.scale.setScalar(0.3 + tt * 7);
    w.material.opacity = Math.max(0, 0.9 * (1 - tt / 1.1));
    w.lookAt(camera.position);
    if (tt > 1.1) { network.remove(w); w.geometry.dispose(); w.material.dispose(); waves.splice(k, 1); }
  }

  // hover cursor feedback
  if (started) {
    const h = pick();
    if (h !== hover) {
      hover = h;
      cursor.classList.toggle('hot', h >= 0 && state[h] === 'vuln');
    }
  }

  renderer.render(scene, camera);
}
frame();

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

/* ---------- boot sequence ---------- */
const bootLines = [
  '> initialising secure shell …',
  '> loading kernel modules ........ [ OK ]',
  '> mapping attack surface ......... [ OK ]',
  '> enumerating subdomains ......... [ OK ]',
  '> fingerprinting services ........ [ OK ]',
  '> validating exploitability ...... [ OK ]',
  '> proof-of-exploit ready',
  '> access granted. welcome.',
];
(async function boot() {
  const logEl = $('#boot-log'), fill = $('#boot-fill'), pct = $('#boot-pct');
  const delay = reduce ? 0 : 230;
  for (let i = 0; i < bootLines.length; i++) {
    logEl.textContent += bootLines[i] + '\n';
    const p = Math.round(((i + 1) / bootLines.length) * 100);
    fill.style.width = p + '%'; pct.textContent = p + '%';
    await new Promise((r) => setTimeout(r, delay));
  }
  await new Promise((r) => setTimeout(r, reduce ? 0 : 350));
  $('#boot').classList.add('done');
  started = true;
  document.querySelectorAll('#hero .kicker,#hero h1,#hero .lead').forEach((e) => scramble(e, 1400));
  log('[*] connection established', 'dim');
  log('[!] 14 exposed nodes found — click them', 'bad');
})();

/* custom cursor initial pos */
cursor.style.transform = `translate(${innerWidth / 2}px,${innerHeight / 2}px)`;

/* ---------- matrix code rain (2D canvas over the 3D scene) ---------- */
const rain = $('#rain'), rc = rain.getContext('2d');
const FS = 15;
let rainCols = [];
function rainSize() {
  rain.width = innerWidth; rain.height = innerHeight;
  rainCols = Array.from({ length: Math.ceil(innerWidth / FS) }, () => Math.random() * (innerHeight / FS));
}
rainSize();
addEventListener('resize', rainSize);
const GLY = '01ABCDEF<>/\\{}[]$#@%&*+=ｱｲｳｴｵｶｷｸｹｺｻｼｽ';
let rainLast = 0;
function rainDraw(now) {
  requestAnimationFrame(rainDraw);
  if (!rainOn || document.hidden || now - rainLast < 45) return;
  rainLast = now;
  rc.globalCompositeOperation = 'destination-out';
  rc.fillStyle = 'rgba(0,0,0,0.14)';
  rc.fillRect(0, 0, rain.width, rain.height);
  rc.globalCompositeOperation = 'source-over';
  rc.font = FS + 'px monospace';
  const mx = ((mouse.x + 1) / 2) * innerWidth;
  for (let i = 0; i < rainCols.length; i++) {
    const x = i * FS, y = rainCols[i] * FS;
    const near = Math.abs(x - mx) < 70;
    rc.fillStyle = near ? '#ff3d5a' : Math.random() > 0.97 ? '#d8fff0' : '#3dffa0';
    rc.fillText(GLY[(Math.random() * GLY.length) | 0], x, y);
    rainCols[i] = y > rain.height && Math.random() > 0.975 ? 0 : rainCols[i] + 1 + vel * 40;
  }
}
if (!reduce) requestAnimationFrame(rainDraw);

/* ---------- decrypt / scramble text effect ---------- */
const CH = '!<>-_\\/[]{}=+*^?#01ABCDEF';
function scramble(el, dur = 900) {
  if (reduce || el._sc) return;
  el._sc = true;
  const parts = [];
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let nd;
  while ((nd = w.nextNode())) if (nd.nodeValue.trim()) parts.push([nd, nd.nodeValue]);
  const total = parts.reduce((a, [, s]) => a + s.length, 0) || 1;
  const t0 = performance.now();
  (function step(now) {
    const k = Math.min(1, (now - t0) / dur);
    let off = 0;
    parts.forEach(([node, orig]) => {
      let out = '';
      for (let i = 0; i < orig.length; i++) {
        const c = orig[i];
        out += c === ' ' || c === '\n' || k >= 0.12 + ((off + i) / total) * 0.88 ? c : CH[(Math.random() * CH.length) | 0];
      }
      off += orig.length;
      node.nodeValue = out;
    });
    if (k < 1) requestAnimationFrame(step);
    else { parts.forEach(([node, o]) => (node.nodeValue = o)); el._sc = false; }
  })(t0);
}
document.querySelectorAll('#nav a,.btn,.chips span,.card h3,.logo,.stats b').forEach((el) =>
  el.addEventListener('pointerenter', () => scramble(el, 520))
);

/* ---------- hex-dump edge strips ---------- */
function hexStr(n) {
  let s = '';
  for (let i = 0; i < n; i++) s += ((Math.random() * 256) | 0).toString(16).padStart(2, '0').toUpperCase() + ' ';
  return s;
}
const sl = hexStr(300), sr = hexStr(300);
$('#stripL').textContent = sl + sl;
$('#stripR').textContent = sr + sr;

/* ---------- live SHA-256 of your scroll + mouse state ---------- */
const cipherEl = $('#cipher');
async function cipherTick() {
  if (!(window.crypto && crypto.subtle)) return;
  const msg = `scroll=${scrollP.toFixed(4)}|x=${mouse.x.toFixed(2)}|y=${mouse.y.toFixed(2)}`;
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(msg));
  const h = [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  cipherEl.textContent = `SHA-256(state) ${h.slice(0, 24)}…${h.slice(-8)}`;
}
setInterval(cipherTick, 120);

/* ---------- terminal + i18n ---------- */
initI18n();
initTerminal({
  log,
  toggleRain() {
    rainOn = !rainOn;
    if (!rainOn) rc.clearRect(0, 0, rain.width, rain.height);
    return rainOn;
  },
  stats: () => ({ total: NODES, patched, vuln: state.filter((s) => s === 'vuln').length }),
  celebrate() {
    shake = 2;
    canvas.classList.remove('burst'); void canvas.offsetWidth; canvas.classList.add('burst');
    for (let k = 0; k < 8; k++) setTimeout(() => shockwave((Math.random() * NODES) | 0), k * 140);
  },
});
