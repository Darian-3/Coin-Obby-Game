'use strict';
const T = THREE, $ = id => document.getElementById(id), rnd = (a, b) => a + Math.random() * (b - a);
const yt = window.ytgame && ytgame.IN_PLAYABLES_ENV ? ytgame : null;
const KEY = 'kloetzchen-insel';
const S = { coins: 0, xp: 0, char: 0, outfit: 0, owned: [0], music: true, sfx: true, day: '', q: [0, 0, 0], done: [0, 0, 0], bestH: 0, bestF: 1, summit: '', power: {}, off: {} };
// [Name, Haut, Haare, Extra: 0 Haare, 1 Fuchsohren, 2 Antenne]
const CHARS = [['Mia', 0xffc99c, 0x9a4f2c, 0], ['Ben', 0xb9794f, 0x2b2b35, 0], ['Fuchsi', 0xff9440, 0xfff1dc, 1], ['Robo', 0xb8d4e8, 0xff5a6e, 2]];
// [Name, Preis, Level, Shirt, Hose, Hut]
const OUT = [['Abenteurer', 0, 1, 0x3d8bff, 0x34456b], ['Sonnenschein', 30, 1, 0xffd23f, 0x2fbf71], ['Beerenpink', 60, 2, 0xff5fa2, 0x7b4fd6], ['Frosch-Held', 100, 3, 0x2fbf71, 0x146b45, 0x7be04f], ['Kapitän', 150, 4, 0xffffff, 0x213a6b, 0x213a6b], ['Königlich', 300, 6, 0xe63b4a, 0x7b1f4f, 0xffd23f]];
const POOL = [['coin', 'Sammle 20 Münzen', 20], ['jump', 'Springe 25-mal', 25], ['star', 'Finde 2 Sterne', 2], ['floor', 'Schaffe 3 Etagen', 3], ['run', 'Renne 30 Sekunden', 30], ['floor', 'Schaffe 5 Etagen', 5]];
const POWERS = [['double', '🦘', 'Double Jump', 'Zweiter Sprung in der Luft', 250], ['high', '🚀', 'High Jump', 'Du springst viel höher', 400], ['speed', '⚡', 'Speed Boost', 'Du läufst schneller', 300], ['slow', '🪂', 'Slow Fall', 'Du fällst langsamer', 500], ['magnet', '🧲', 'Coin Magnet', 'Münzen fliegen zu dir', 750]];
const has = id => !!S.power[id] && !S.off[id];
const today = new Date().toLocaleDateString('sv');
const QUESTS = [0, 1, 2].map(i => POOL[(Math.floor(Date.parse(today) / 864e5) + i * 2) % 6]);
const col = c => '#' + c.toString(16).padStart(6, '0');

/* ---------- Szene ---------- */
const cv = $('c');
const renderer = new T.WebGLRenderer({ canvas: cv, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene();
scene.background = new T.Color(0x9fdcff);
scene.fog = new T.Fog(0x9fdcff, 80, 240);
const cam = new T.PerspectiveCamera(60, 1, .1, 600);
scene.add(new T.HemisphereLight(0xffffff, 0xc4cbb0, .72));
const sun = new T.DirectionalLight(0xfff0c8, .55);
sun.castShadow = true;
sun.shadow.normalBias = .05;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -28, right: 28, top: 28, bottom: -28 });
scene.add(sun, sun.target);
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  cam.aspect = innerWidth / innerHeight;
  cam.fov = cam.aspect < 1 ? 75 : 60;
  cam.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

/* ---------- Bausteine ---------- */
const cube = new T.BoxGeometry(1, 1, 1), mats = {};
const coinGeo = new T.CylinderGeometry(.45, .45, .15, 14).rotateX(Math.PI / 2), starGeo = new T.OctahedronGeometry(.65);
const mat = c => mats[c] || (mats[c] = new T.MeshLambertMaterial({ color: c }));
function mesh(geo, c, x, y, z, p = scene) {
  const m = new T.Mesh(geo, mat(c));
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  p.add(m);
  return m;
}
function box(w, h, d, c, x, y, z, p) {
  const m = mesh(cube, c, x, y, z, p);
  m.scale.set(w, h, d);
  return m;
}
function group(x, y, z, p = scene) {
  const g = new T.Group();
  g.position.set(x, y, z);
  p.add(g);
  return g;
}
const solids = [], sway = [], zones = [], flags = [], items = [], animals = [], chicks = [], parts = [], movers = [];
function solid(w, h, d, c, x, y, z) {
  const s = { m: box(w, h, d, c, x, y, z), w, h, d };
  solids.push(s);
  return s;
}
function label(text, x, y, z) {
  const c = document.createElement('canvas');
  c.width = 320; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 320, 64);
  g.fillStyle = '#213a6b'; g.font = 'bold 30px "Trebuchet MS",sans-serif'; g.textAlign = 'center';
  g.fillText(text, 160, 43);
  const s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c) }));
  s.position.set(x, y, z); s.scale.set(5, 1, 1); scene.add(s);
}
function pad(x, z, c, fn) {
  box(3, .16, 3, c, x, .08, z);
  zones.push({ x, z, fn, in: false });
}
function tree(x, z) {
  solid(.8, 3, .8, 0x96623a, x, 1.5, z);
  const g = group(x, 3, z);
  box(3.2, 1.6, 3.2, 0x2e9e55, 0, .5, 0, g);
  box(2.1, 1.2, 2.1, 0x45bd68, 0, 1.8, 0, g);
  sway.push(g);
}
function house(x, z, wall, roof) {
  solid(7, 4, 6, wall, x, 2, z);
  mesh(new T.ConeGeometry(5.4, 3, 4), roof, x, 5.5, z).rotation.y = Math.PI / 4;
  box(1.4, 2.4, .2, 0x7a4a2b, x, 1.2, z + 3.05);
  for (const dx of [-2.2, 2.2]) box(1.4, 1.3, .2, 0x8fdcff, x + dx, 2.3, z + 3.05);
}

/* ---------- Welt ---------- */
box(400, 1, 400, 0x35b6e8, 0, -3.5, 0).castShadow = false;
solid(96, 3, 96, 0xffe39a, 0, -2.1, 0);
solid(90, 3, 90, 0x72d36b, 0, -1.5, 0);
[[-24, 12], [-14, 26], [26, 24], [-30, -20], [30, -28], [24, -6], [-26, 34], [36, 10]].forEach(a => tree(...a));
for (let i = 0; i < 70; i++) {
  const g = group(rnd(-34, -10), 0, rnd(8, 32));
  box(.1, .5, .1, 0x2e9e55, 0, .25, 0, g);
  box(.35, .25, .35, [0xff5fa2, 0xffd23f, 0xffffff, 0x9b6bff][i % 4], 0, .6, 0, g);
  sway.push(g);
}
function animal(x, z, body, head, s = 1) {
  const g = group(x, 0, z);
  box(1, .7, 1.4, body, 0, .65, 0, g);
  box(.75, .7, .7, head, 0, 1.2, .75, g);
  for (const e of [-.18, .18]) box(.13, .15, .05, 0x222233, e, 1.3, 1.11, g);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(.22, .35, .22, 0xff9440, a * .3, .17, b * .45, g);
  g.scale.setScalar(s);
  const o = { g, hx: x, hz: z, t: 0, a: 0 };
  animals.push(o);
  return o;
}
[[-8, 22], [-30, 34], [22, 30], [34, 8], [-34, -14]].forEach(([x, z]) => animal(x, z, 0xffffff, 0xffd9c2));
for (let i = 0; i < 9; i++) { const c = group(rnd(-60, 60), rnd(30, 140), rnd(-70, -35)); box(7, 1.6, 4, 0xffffff, 0, 0, 0, c).castShadow = false; sway.push(c); c.userData.cloud = true; }

function item(type, x, y, z, on) {
  const m = mesh(type === 'coin' ? coinGeo : starGeo, type === 'coin' ? 0xffc414 : 0xff5fd2, x, y, z);
  items.push({ type, m, on, home: m.position.clone(), back: 0, pull: false });
}
const RAD = 11, FH = 12, TOP = 120, START = new T.Vector3(Math.sin(-.45) * RAD, 0, Math.cos(-.45) * RAD);
const THEMES = [0xff5fa2, 0x3d8bff, 0xff9f43, 0x4cd964, 0x9b6bff, 0x2ed8c3, 0xffd23f, 0xff6b5a, 0x6c7cff, 0xf4f7ff];
const NAMES = ['Start', 'Stege', 'Wanderer', 'Wirbel', 'Schweben', 'Blinker', 'Aufzüge', 'Drahtseil', 'Turbo', 'Finale'];
const TYPES = ['normal', 'beam', 'move', 'spin', 'blocks', 'blink', 'lift', 'beam', 'move', 'mix'];
const steps = [], spinners = [], blinkers = [];
const shade = c => (c & 0xfefefe) >> 1;
THEMES.forEach((c, f) => {
  solid(5, FH, 5, 0x7f7f7f + shade(c), 0, f * FH + FH / 2, 0);
  box(6, .7, 6, c, 0, (f + 1) * FH, 0);
});
for (let i = 0; i < 80; i++) {
  const f = i >> 3, k = i % 8, a = i * .45, x = Math.sin(a) * RAD, z = Math.cos(a) * RAD, y = (i + 1) * 1.5, hard = f / 9;
  let type = k === 7 ? 'rest' : TYPES[f];
  if (type === 'mix') type = ['move', 'spin', 'blink', 'blocks'][k % 4];
  let w = 3.4 - hard, d = w;
  if (type === 'rest') w = d = 4.6;
  if (type === 'spin') w = d = 4.4;
  if (type === 'blocks') w = d = 2.2 - hard * .4;
  if (type === 'beam') { const alongX = Math.abs(Math.cos(a)) > Math.abs(Math.sin(a)), thin = 1.3 - hard * .4; w = alongX ? 4 : thin; d = alongX ? thin : 4; }
  const color = i === 79 ? 0xffc414 : THEMES[f];
  const p0 = solid(w, .7, d, color, x, y - .35, z);
  box(.75, .7, .75, shade(color), 0, -.8, 0, p0.m);
  Object.assign(p0, { type, i, a, bx: x, by: y - .35, bz: z });
  steps.push(p0);
  if (type === 'move' || type === 'lift') movers.push(p0);
  if (type === 'blink' && k % 2) blinkers.push(p0);
  if (type === 'spin') spinners.push({ bar: box(4.2, .5, .45, 0xe63b4a, x, y + .45, z), x, y, z, speed: (k % 2 ? 1 : -1) * (1.2 + hard) });
  item(k === 7 ? 'star' : 'coin', x, y + 1.2, z, p0);
  if (k === 7 && f < 9) label(`Etage ${f + 2}: ${NAMES[f + 1]}`, x, y + 3.4, z);
  if (i === 79) { box(.5, 1, .5, 0xffc414, x, y + 3, z); box(1.8, 1.2, 1.2, 0xffd23f, x, y + 4, z); label('Gipfel 120 m', x, y + 5.8, z); }
}
for (let a = 0; a < 12; a++) item('coin', Math.sin(a / 2) * 18, 1.2, Math.cos(a / 2) * 18);
const balloon = new T.SphereGeometry(1.3, 10, 8);
for (let i = 0; i < 70; i++) {
  const ang = rnd(0, 6.28), r = rnd(24, 60), y = rnd(25, 150);
  mesh(y < 80 ? balloon : starGeo, THEMES[i % 9], Math.sin(ang) * r, y, Math.cos(ang) * r).castShadow = false;
}
const skyLow = new T.Color(0x9fdcff), skyHigh = new T.Color(0x3b2f8f);

/* ---------- Figur ---------- */
const hero = group(0, 0, 8), p = hero.position;
let limbs = [];
function dress() {
  hero.clear();
  const [, skin, hair, extra] = CHARS[S.char], [, , , shirt, pants, hat] = OUT[S.outfit];
  box(.9, .95, .5, shirt, 0, 1.3, 0, hero);
  box(.82, .76, .72, skin, 0, 2.17, 0, hero);
  for (const x of [-.19, .19]) box(.13, .17, .05, 0x222233, x, 2.23, .37, hero);
  box(.3, .07, .05, 0xc2415a, 0, 1.98, .37, hero);
  if (extra === 0) { box(.9, .22, .8, hair, 0, 2.63, -.02, hero); box(.9, .5, .15, hair, 0, 2.35, -.4, hero); }
  if (extra === 1) for (const x of [-.27, .27]) { box(.24, .4, .16, skin, x, 2.72, 0, hero); box(.12, .2, .05, hair, x, 2.72, .09, hero); }
  if (extra === 2) { box(.08, .4, .08, 0x555f7a, 0, 2.75, 0, hero); box(.22, .22, .22, hair, 0, 3, 0, hero); }
  if (hat !== undefined) { box(1, .14, .9, hat, 0, 2.62, 0, hero); box(.55, .35, .5, hat, 0, 2.82, 0, hero); }
  limbs = [[-.62, 1.72, shirt], [.62, 1.72, shirt], [-.23, .85, pants], [.23, .85, pants]].map(([x, y, c], i) => {
    const g = group(x, y, 0, hero);
    box(i < 2 ? .28 : .38, .85, .38, c, 0, -.42, 0, g);
    if (i < 2) box(.27, .22, .37, skin, 0, -.95, 0, g);
    return g;
  });
}

/* ---------- Ton (ohne Audiodateien) ---------- */
let ac, audioOn = true, paused = false, beat = 0, beatT = 0;
function initAudio() {
  const A = window.AudioContext || window.webkitAudioContext;
  if (!ac && A) ac = new A();
  if (ac && audioOn && !paused) ac.resume();
}
function tone(f, d = .12, type = 'square', vol = .06, to = f) {
  if (!ac || !audioOn || paused || ac.state !== 'running') return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(.001, t + d);
  o.connect(g).connect(ac.destination);
  o.start(t); o.stop(t + d);
}
const sfx = (...a) => { if (S.sfx) tone(...a); };
const fanfare = () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(sfx, i * 110, f, .2, 'triangle', .12));
const MELODY = [0, 4, 7, 9, 7, 4, 2, 4, 5, 9, 12, 9, 7, 4, 2, -3];

/* ---------- Fortschritt ---------- */
let dirty = false, canSave = false, toastTimer;
function save() {
  if (!canSave) return;
  dirty = false;
  const data = JSON.stringify(S);
  if (yt) yt.game.saveData(data).catch(() => yt.health.logWarning());
  else try { localStorage.setItem(KEY, data); } catch { /* Speicher gesperrt */ }
}
const level = () => 1 + Math.floor(S.xp / 100);
function hud() {
  $('coins').textContent = S.coins;
  $('rec').textContent = `${S.bestH} m (E${S.bestF})`;
  $('power').textContent = POWERS.filter(x => has(x[0])).map(x => x[1]).join(' ');
}
function toast(msg) {
  const e = $('toast');
  e.textContent = msg;
  e.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => e.classList.remove('show'), 2400);
}
function burst(x, y, z, c, n = 9) {
  for (let i = 0; i < n; i++) {
    const m = box(.18, .18, .18, c, x, y, z);
    m.castShadow = false;
    parts.push({ m, v: new T.Vector3(rnd(-4, 4), rnd(1, 8), rnd(-4, 4)), t: .8 });
  }
}
function reward(coins, xp) {
  const before = level();
  S.coins += coins; S.xp += xp; dirty = true;
  if (level() > before) {
    S.coins += 25;
    toast(`Level ${level()}! +25 Münzen 🎉`);
    [0xff5fa2, 0xffd23f, 0x3d8bff].forEach(c => burst(p.x, p.y + 3, p.z, c, 14));
    fanfare();
  }
  hud();
}
function progress(type, n = 1) {
  QUESTS.forEach((q, i) => {
    if (q[0] !== type || S.done[i]) return;
    S.q[i] += n; dirty = true;
    if (S.q[i] >= q[2]) { S.done[i] = 1; reward(30, 50); toast('Aufgabe geschafft! +30 Münzen'); fanfare(); }
  });
}

/* ---------- Steuerung ---------- */
const keys = {}, joy = { x: 0, y: 0, id: null };
let yaw = 0, pitch = .3, drag = null, jumpQueued = false, menuOpen = true, started = false;
let touch = matchMedia('(pointer: coarse)').matches;
addEventListener('keydown', e => {
  keys[e.code] = true;
  if (menuOpen) return;
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) jumpQueued = true; }
});
addEventListener('keyup', e => { keys[e.code] = false; });
function release() {
  for (const k in keys) keys[k] = false;
  joy.x = joy.y = 0; joy.id = drag = null; jumpQueued = false;
  $('stick').firstElementChild.style.transform = '';
}
addEventListener('blur', release);
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('touchstart', () => { touch = true; if (!menuOpen) $('touch').hidden = false; }, { passive: true });
const stick = $('stick');
function steer(e) {
  const r = stick.getBoundingClientRect();
  let x = (e.clientX - r.left - r.width / 2) / 45, y = (e.clientY - r.top - r.height / 2) / 45;
  const l = Math.hypot(x, y);
  if (l > 1) { x /= l; y /= l; }
  joy.x = x; joy.y = y;
  stick.firstElementChild.style.transform = `translate(${x * 40}px,${y * 40}px)`;
}
stick.onpointerdown = e => { joy.id = e.pointerId; stick.setPointerCapture(e.pointerId); steer(e); };
stick.onpointermove = e => { if (e.pointerId === joy.id) steer(e); };
stick.onpointerup = stick.onpointercancel = () => { joy.x = joy.y = 0; joy.id = null; stick.firstElementChild.style.transform = ''; };
$('jump').onpointerdown = e => { e.preventDefault(); jumpQueued = true; };
cv.onpointerdown = e => { drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); };
cv.onpointermove = e => {
  if (!drag || drag.id !== e.pointerId) return;
  yaw -= (e.clientX - drag.x) * .006;
  pitch = Math.min(1.2, Math.max(.05, pitch + (e.clientY - drag.y) * .004));
  drag.x = e.clientX; drag.y = e.clientY;
};
cv.onpointerup = cv.onpointercancel = () => { drag = null; };

/* ---------- Menü ---------- */
let tab = '';
const row = (title, sub, action = '', text = '', off = false, color) =>
  `<div class="row">${color === undefined ? '' : `<span class="sw" style="background:${col(color)}"></span>`}<b>${title}<small>${sub}</small></b>${text ? `<button data-a="${action}" ${off ? 'disabled' : ''}>${text}</button>` : ''}</div>`;
function show(t) {
  tab = t;
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
  $('stats').textContent = `🪙 ${S.coins}   🏆 ${S.bestH} m, Etage ${S.bestF}   ⭐ Level ${level()}`;
  let h = '';
  if (t === 'char') h = CHARS.map((c, i) => row(c[0], '', 'char:' + i, S.char === i ? '✓ Gewählt' : 'Wählen', S.char === i, c[1])).join('');
  if (t === 'shop') h = POWERS.map(([id, icon, name, text, price]) => S.power[id]
    ? row(`${icon} ${name}`, `${text}. Freigeschaltet`, 'power:' + id, S.off[id] ? 'Aus' : '✓ An')
    : row(`${icon} ${name}`, text, 'power:' + id, `Kaufen 🪙 ${price}`, S.coins < price)).join('') +
    OUT.map(([name, price, lv, shirt], i) => {
      const own = S.owned.includes(i);
      return row(name, 'Outfit', 'shop:' + i, S.outfit === i ? '✓ An' : own ? 'Anziehen' : level() < lv ? 'Ab Level ' + lv : '🪙 ' + price, S.outfit === i || (!own && (level() < lv || S.coins < price)), shirt);
    }).join('');
  if (t === 'quest') h = QUESTS.map((q, i) => row((S.done[i] ? '✅ ' : '🎯 ') + q[1], `${Math.min(Math.floor(S.q[i]), q[2])} von ${q[2]}, Belohnung: 30 Münzen`)).join('') +
    row('🏔️ Höhen-Bonus', 'Jede neue höchste Etage bringt Extra-Münzen') +
    row('👑 Gipfel', S.summit === today ? 'Heute bezwungen!' : 'Klettere auf 120 m: +300 Münzen');
  if (t === 'set') h = row('🎵 Musik', '', 'music', S.music ? 'An' : 'Aus') + row('🔊 Geräusche', '', 'sfx', S.sfx ? 'An' : 'Aus') +
    row('🏠 Festgesteckt?', '', 'home', 'Zum Start') +
    row('Steuerung', 'WASD: laufen, Umschalt: rennen, Leertaste: springen, Maus ziehen: umsehen. Am Handy: Joystick, ⬆ und Wischen.');
  $('panel').innerHTML = h;
}
$('panel').onclick = e => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  const [a, n] = b.dataset.a.split(':'), i = +n;
  initAudio();
  if (a === 'char') S.char = i;
  if (a === 'power') {
    if (S.power[n]) S.off[n] = !S.off[n];
    else {
      const price = POWERS.find(x => x[0] === n)[4];
      if (S.coins < price) return;
      S.coins -= price; S.power[n] = true; fanfare();
    }
  }
  if (a === 'shop') {
    if (!S.owned.includes(i)) {
      if (S.coins < OUT[i][1] || level() < OUT[i][2]) return;
      S.coins -= OUT[i][1]; S.owned.push(i); fanfare();
    }
    S.outfit = i;
  }
  if (a === 'music') S.music = !S.music;
  if (a === 'sfx') S.sfx = !S.sfx;
  if (a === 'home') { toStart(); closeMenu(); }
  dress(); hud(); save();
  if (menuOpen) show(tab);
};
document.querySelector('nav').onclick = e => { const b = e.target.closest('button'); if (b) { initAudio(); sfx(520, .08); show(tab === b.dataset.tab ? '' : b.dataset.tab); } };
function openMenu(t = '') {
  menuOpen = true; release();
  $('menu').hidden = false;
  $('hud').hidden = $('touch').hidden = true;
  show(t); save();
}
function closeMenu() {
  menuOpen = false;
  $('menu').hidden = true;
  $('hud').hidden = false;
  $('touch').hidden = !touch;
  $('play').textContent = '▶ Weiterspielen';
  document.activeElement.blur();
}
$('play').onclick = () => {
  initAudio(); closeMenu();
  if (!started) toast('Klettere den Turm hinauf!');
  started = true;
};
$('open').onclick = () => openMenu();
$('shop').onclick = () => openMenu('shop');

/* ---------- Spielschleife ---------- */
const camGoal = new T.Vector3(), R = .4, H = 2.5;
let vy = 0, ground = null, air = 0, walk = 0, squash = 0, time = 0;
let lost = false, lastY = 0, climb = 1, airJumps = 0, knock = 0, kx = 0, kz = 0, shownH = -1;
function toStart() { p.copy(START); vy = 0; lost = false; lastY = 0; climb = 1; knock = 0; yaw = 0; ground = null; }
function collide(axis, v) {
  p[axis] += v;
  for (const s of solids) {
    const q = s.m.position, top = q.y + s.h / 2;
    if (s.off || (lost && top > .1)) continue; // beim Absturz fällt man durch den ganzen Turm
    if (Math.abs(p.x - q.x) >= s.w / 2 + R || Math.abs(p.z - q.z) >= s.d / 2 + R || p.y >= top || p.y + H <= q.y - s.h / 2) continue;
    if (axis === 'y') {
      if (v <= 0) { p.y = top; ground = s; } else p.y = q.y - s.h / 2 - H;
      vy = 0;
    } else if (air < .1 && top - p.y < .7) p.y = top;
    else p[axis] = q[axis] - Math.sign(v) * ((axis === 'x' ? s.w : s.d) / 2 + R + .001);
  }
}
function play(dt) {
  let ix = !!(keys.KeyD || keys.ArrowRight) - !!(keys.KeyA || keys.ArrowLeft) + joy.x;
  let iz = !!(keys.KeyS || keys.ArrowDown) - !!(keys.KeyW || keys.ArrowUp) + joy.y;
  if (lost) ix = iz = 0;
  let len = Math.hypot(ix, iz);
  if (len > 1) { ix /= len; iz /= len; len = 1; }
  const run = keys.ShiftLeft || keys.ShiftRight || (joy.id !== null && len > .95);
  const speed = (run ? 9.5 : 7) * (has('speed') ? 1.4 : 1);
  const cy = Math.atan2(p.x, p.z) - Math.PI / 2 + yaw, sin = Math.sin(cy), cos = Math.cos(cy);
  const vx = (ix * cos + iz * sin) * speed, vz = (iz * cos - ix * sin) * speed;
  if (ground && ground.dx !== undefined) { p.x += ground.dx; p.y += ground.dy; p.z += ground.dz; }
  knock -= dt;
  const mx = vx + (knock > 0 ? kx : 0), mz = vz + (knock > 0 ? kz : 0);
  if (mx) collide('x', mx * dt);
  if (mz) collide('z', mz * dt);
  if (jumpQueued && !lost) {
    const power = has('high') ? 15 : 11.5;
    if (air < .14) { vy = power; air = 1; progress('jump'); sfx(300, .18, 'square', .05, 700); }
    else if (has('double') && !airJumps) { airJumps = 1; vy = power; burst(p.x, p.y, p.z, 0xffffff); sfx(500, .18, 'square', .05, 1100); }
  }
  jumpQueued = false;
  const glide = has('slow') && vy < 0 && !lost;
  vy = Math.max(vy - (glide ? 14 : 28) * dt, lost ? -45 : glide ? -6 : -25);
  const wasAir = air > .2;
  ground = null;
  collide('y', vy * dt);
  air = ground ? 0 : air + dt;
  if (ground) { airJumps = 0; if (wasAir) { squash = .22; burst(p.x, p.y + .1, p.z, 0xffffff, 5); } }

  // Absturz: tiefer als 4,5 m unter den letzten Halt = ganz nach unten
  if (!ground && !lost && p.y < lastY - 4.5) { lost = true; toast('Abgestürzt! Es geht ganz nach unten …'); sfx(600, 1, 'sine', .12, 70); }
  if (ground) lastY = p.y;
  if (lost) {
    p.x += (START.x - p.x) * Math.min(1, dt * 2); p.z += (START.z - p.z) * Math.min(1, dt * 2);
    if (ground) { toStart(); burst(p.x, 1, p.z, 0xffd23f, 16); toast('Neuer Versuch! Deine Münzen bleiben.'); save(); }
  }
  if (p.y < -2.8) toStart();

  for (const q of spinners) {
    const th = q.bar.rotation.y, dx = p.x - q.x, dz = p.z - q.z;
    const along = dx * Math.cos(th) - dz * Math.sin(th), side = dx * Math.sin(th) + dz * Math.cos(th);
    if (!lost && knock <= 0 && Math.abs(along) < 2.3 && Math.abs(side) < .62 && p.y < q.y + .7 && p.y > q.y - .5) {
      const dir = Math.sign(q.speed * along) || 1;
      kx = -Math.sin(th) * dir * 8; kz = -Math.cos(th) * dir * 8; knock = .3; vy = 6;
      sfx(200, .25, 'sine', .14, 500);
    }
  }

  if (p.y < .1) climb = 1;
  const floor = Math.min(10, 1 + Math.floor(Math.max(0, p.y + .1) / FH));
  if (ground) {
    if (Math.floor(p.y + .01) > S.bestH) { S.bestH = Math.floor(p.y + .01); dirty = true; hud(); }
    if (floor > climb) {
      climb = floor; progress('floor');
      const record = floor > S.bestF, bonus = record ? 30 + floor * 10 : 10;
      if (record) S.bestF = floor;
      reward(bonus, record ? 40 : 10);
      toast(`${record ? 'Neue ' : ''}Etage ${floor}! +${bonus} Münzen`); fanfare(); save();
      if (record && yt) yt.engagement.sendScore({ value: S.bestH }).catch(() => yt.health.logWarning());
    }
    if (p.y >= TOP - .1 && S.summit !== today) {
      S.summit = today; reward(300, 200); toast('👑 Gipfel erreicht! +300 Münzen'); burst(p.x, p.y + 3, p.z, 0xffd23f, 40); fanfare(); save();
    }
  }

  const magnet = has('magnet') && !lost;
  for (const it of items) {
    const m = it.m;
    if (it.on && !it.pull) m.position.set(it.on.m.position.x, it.on.m.position.y + 1.55, it.on.m.position.z);
    if (!m.visible) { if (time > it.back) m.visible = true; continue; }
    const dx = p.x - m.position.x, dy = p.y + 1.3 - m.position.y, dz = p.z - m.position.z;
    if (!magnet && it.pull) { it.pull = false; m.position.copy(it.home); }
    if (magnet && Math.hypot(dx, dy, dz) < 7) it.pull = true;
    if (it.pull) { const k = Math.min(1, dt * 10); m.position.x += dx * k; m.position.y += dy * k; m.position.z += dz * k; }
    if (!lost && Math.hypot(dx, dz) < 1.2 && Math.abs(dy) < 1.7) {
      const star = it.type === 'star';
      burst(m.position.x, m.position.y, m.position.z, star ? 0xff5fd2 : 0xffd23f);
      sfx(star ? 700 : 988, star ? .4 : .12, 'square', .05, star ? 1600 : 1319);
      m.visible = false; it.pull = false; m.position.copy(it.home); it.back = time + (star ? 90 : 30);
      reward(star ? 25 : 5, star ? 20 : 3);
      progress(it.type);
    }
  }
  if (len > .1) {
    const d = Math.atan2(vx, vz) - hero.rotation.y;
    hero.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 14);
    walk += dt * speed * 1.7;
    if (run) progress('run', dt);
  }
  const swing = len > .1 ? Math.sin(walk) * (run ? 1.1 : .7) : Math.sin(time * 2) * .05;
  limbs.forEach((l, i) => { l.rotation.x = air > .1 ? (i < 2 ? -2.7 : (i === 2 ? -.6 : .4)) : swing * (i === 0 || i === 3 ? 1 : -1); });
  if (Math.floor(p.y) !== shownH) {
    shownH = Math.floor(p.y);
    $('h').textContent = `${Math.max(0, shownH)} m · E${floor}`;
    $('fill').style.height = Math.min(100, Math.max(0, p.y / TOP * 100)) + '%';
  }
  $('mark').style.bottom = Math.min(100, S.bestH / TOP * 100) + '%';
}
function animate(dt) {
  if (started && S.music && (beatT += dt) > .27) {
    beatT = 0;
    const f = 2 ** (MELODY[beat % 16] / 12);
    tone(392 * f, .24, 'triangle', .045);
    if (beat % 4 === 0) tone(131 * f, .5, 'sine', .06);
    beat++;
  }
  if (menuOpen && started) return; // Pause
  time += dt;
  for (const s of movers) {
    const q = s.m.position, lift = s.type === 'lift';
    const o = Math.sin(time * (.8 + s.i / 100) + s.i) * (lift ? .7 : 1.4 + s.i / 90);
    const x = s.bx + (lift ? 0 : Math.sin(s.a) * o), y = s.by + (lift ? o : 0), z = s.bz + (lift ? 0 : Math.cos(s.a) * o);
    s.dx = x - q.x; s.dy = y - q.y; s.dz = z - q.z;
    q.set(x, y, z);
  }
  for (const s of blinkers) {
    const v = Math.sin(time * 1.5 + s.i);
    s.off = v < -.5;
    s.m.visible = !s.off && (v > -.2 || Math.floor(time * 10) % 2 === 0);
  }
  for (const q of spinners) q.bar.rotation.y += q.speed * dt;
  if (!menuOpen) play(dt);
  else yaw += dt * .08;
  sway.forEach((g, i) => {
    if (g.userData.cloud) { g.position.x += dt; if (g.position.x > 70) g.position.x = -70; }
    else g.rotation.z = Math.sin(time * 1.6 + i) * .05;
  });
  for (const it of items) it.m.rotation.y += dt * 2.5;
  for (const a of animals) {
    const g = a.g, q = g.position;
    if ((a.t -= dt) < 0) { a.t = rnd(1, 4); a.a = Math.hypot(a.hx - q.x, a.hz - q.z) > 3 ? Math.atan2(a.hx - q.x, a.hz - q.z) : rnd(0, 6.28); }
    q.x += Math.sin(a.a) * dt; q.z += Math.cos(a.a) * dt; q.y = Math.abs(Math.sin(time * 8)) * .15;
    g.rotation.y = a.a;
  }
  for (let i = parts.length - 1; i >= 0; i--) {
    const q = parts[i];
    q.v.y -= 18 * dt; q.m.position.addScaledVector(q.v, dt); q.t -= dt;
    if (q.t < 0) { scene.remove(q.m); parts.splice(i, 1); }
  }
  squash = Math.max(0, squash - dt);
  hero.scale.set(1 + squash * .6, 1 - squash, 1 + squash * .6);
  scene.background.copy(skyLow).lerp(skyHigh, Math.min(1, Math.max(0, p.y / TOP)));
  scene.fog.color.copy(scene.background);
  const cy = Math.atan2(p.x, p.z) - Math.PI / 2 + yaw, flat = Math.cos(pitch) * 11;
  camGoal.set(p.x + Math.sin(cy) * flat, p.y + 2 + Math.sin(pitch) * 11, p.z + Math.cos(cy) * flat);
  cam.position.lerp(camGoal, 1 - Math.exp(-12 * dt));
  cam.lookAt(p.x, p.y + 2, p.z);
  sun.position.set(p.x + 14, p.y + 28, p.z + 12);
  sun.target.position.copy(p);
}
let last = 0, raf, firstFrame = false, saveT = 0;
function loop(now) {
  raf = requestAnimationFrame(loop);
  const dt = Math.min(.05, (now - last) / 1000 || 0);
  last = now;
  animate(dt);
  renderer.render(scene, cam);
  if (!firstFrame) { firstFrame = true; if (yt) yt.game.firstFrameReady(); }
  if ((saveT += dt) > 8) { saveT = 0; if (dirty) save(); }
}
function setPaused(v) {
  if (paused === v) return;
  paused = v; release();
  if (v) { cancelAnimationFrame(raf); if (ac) ac.suspend(); save(); }
  else { if (ac && audioOn) ac.resume(); raf = requestAnimationFrame(loop); }
}
if (yt) {
  audioOn = yt.system.isAudioEnabled();
  yt.system.onAudioEnabledChange(on => { audioOn = on; if (ac) on && !paused ? ac.resume() : ac.suspend(); });
  yt.system.onPause(() => setPaused(true));
  yt.system.onResume(() => setPaused(false));
} else document.addEventListener('visibilitychange', () => setPaused(document.hidden));

async function init() {
  dress();
  cam.position.set(0, 8, 19);
  raf = requestAnimationFrame(loop);
  let data;
  try { data = yt ? await yt.game.loadData() : localStorage.getItem(KEY); canSave = true; }
  catch { if (yt) yt.health.logError(); }
  try { if (data) Object.assign(S, JSON.parse(data)); }
  catch { if (yt) yt.health.logWarning(); }
  if (S.day !== today) { S.day = today; S.q = [0, 0, 0]; S.done = [0, 0, 0]; }
  toStart();
  dress(); hud(); show('');
  $('play').disabled = false;
  requestAnimationFrame(() => { if (yt) yt.game.gameReady(); });
}
init();
