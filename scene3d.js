// Объёмная сцена «Вечер начинается»: хозяйка и кот — модели со скелетом поверх кадра пустой комнаты.
// Игра (game.js) кладёт в self.p3 {box, walk, on} и зовёт self.scene3d.sync().
import * as THREE from 'three';
import { GLTFLoader } from './GLTFLoader.js';

const IMG_W = 864, IMG_H = 1152;                 // размер кадра-фона, под него подобрана камера
const WOMAN_H = 1.68, CAT_H = 0.47;              // рост хозяйки и высота сидящего кота, м
// Точки на кадре (доли ширины и высоты), куда встают герои
const P = { womanTo: [.676, .833], womanFrom: [.60, .752], catTo: [.385, .826], catFrom: [.16, .90] };

let renderer, scene, camera, clock, raf = 0, canvas, ready = null, t0 = 0, walkIn = false;
const woman = { root: null, bones: {}, rest: {}, mixer: null, clips: {} }, cat = { root: null, bones: {}, rest: {} };
let romb, shadowW, shadowC;

function ground(u, v) {                           // точка пола под точкой кадра
  const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(u * 2 - 1, 1 - v * 2), camera);
  const k = -r.ray.origin.y / r.ray.direction.y; return r.ray.origin.clone().addScaledVector(r.ray.direction, k);
}
function setupCamera() {
  // Ковёр на кадре — эллипс примерно 1:0,37, значит смотрим на пол под углом около 20°
  camera = new THREE.PerspectiveCamera(27, IMG_W / IMG_H, .1, 60);
  const el = 17 * Math.PI / 180; let D = 5, ty = .9;
  const proj = (y) => new THREE.Vector3(0, y, 0).project(camera).y;
  for (let i = 0; i < 40; i++) {                  // подбираем дальность и точку взгляда: ступни на 83,3% высоты, макушка на 15,5%
    camera.position.set(0, ty + D * Math.sin(el), D * Math.cos(el)); camera.lookAt(0, ty, 0); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
    const f = proj(0), h = proj(WOMAN_H), span = h - f, want = (1 - 2 * .155) - (1 - 2 * .833);
    D *= span / want; ty += (f - (1 - 2 * .833)) * .5 * D * Math.tan(camera.fov * Math.PI / 360);
  }
  camera.position.set(0, ty + D * Math.sin(el), D * Math.cos(el)); camera.lookAt(0, ty, 0); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
}
function blob(r) {                                // мягкая тень-пятно под ногами: дешевле и чище настоящих теней на прозрачном холсте
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  q.addColorStop(0, 'rgba(35,22,10,.42)'); q.addColorStop(.6, 'rgba(35,22,10,.2)'); q.addColorStop(1, 'rgba(35,22,10,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 1.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = .004; m.renderOrder = -1; return m;
}
function fitModel(obj, height) {                  // ставим модель ступнями на пол и приводим к нужному росту
  const g = new THREE.Group(); g.add(obj); obj.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(obj), s = height / (b.max.y - b.min.y);
  obj.scale.multiplyScalar(s); obj.position.set(-(b.min.x + b.max.x) / 2 * s, -b.min.y * s, -(b.min.z + b.max.z) / 2 * s);
  obj.traverse(o => { if (o.isMesh) { o.frustumCulled = false; if (o.material) { o.material.metalness = 0; o.material.roughness = 1; } } });
  return g;
}
const NAMES = { hips: 'Hips', spine: 'Spine02', chest: 'Spine', neck: 'neck', head: 'Head', lUp: 'LeftUpLeg', rUp: 'RightUpLeg', lKnee: 'LeftLeg', rKnee: 'RightLeg',
  lArm: 'LeftArm', rArm: 'RightArm', lElbow: 'LeftForeArm', rElbow: 'RightForeArm', lFoot: 'LeftFoot', rFoot: 'RightFoot' };   // имена костей скелета модели
function mapBones(who) {
  who.root.traverse(o => { if (!o.isBone) return; for (const k in NAMES) if (o.name === NAMES[k]) { who.bones[k] = o; who.rest[k] = o.quaternion.clone(); } });
}
// Повороты кости вокруг осей фигуры (X вправо = сгиб вперёд-назад, Z вперёд = наклон вбок, Y = разворот), поверх позы покоя
const _q = new THREE.Quaternion(), _p = new THREE.Quaternion(), _r = new THREE.Quaternion(), _ax = new THREE.Vector3();
function bend(who, name, ...turns) {
  const b = who.bones[name]; if (!b) return; b.quaternion.copy(who.rest[name]);
  b.parent.getWorldQuaternion(_p).invert(); who.root.getWorldQuaternion(_r);
  for (let i = 0; i < turns.length; i += 2) { if (!turns[i + 1]) continue; _ax.copy(turns[i]).applyQuaternion(_r).applyQuaternion(_p).normalize(); b.quaternion.premultiply(_q.setFromAxisAngle(_ax, turns[i + 1])); }
}
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t), lerp = (a, b, t) => a + (b - a) * t;

async function build() {
  canvas = document.createElement('canvas'); canvas.id = 'gl';
  renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, premultipliedAlpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene(); clock = new THREE.Clock(); setupCamera();
  scene.add(new THREE.HemisphereLight(0xfff1dc, 0x4a3a2c, 1.9));
  const key = new THREE.DirectionalLight(0xffe2b8, 1.5); key.position.set(-3, 3.2, 3.5); scene.add(key);       // тёплый свет от лампы слева
  const rim = new THREE.DirectionalLight(0xffd9a0, .6); rim.position.set(3, 2.2, -1); scene.add(rim);          // огоньки ёлки справа
  const L = new GLTFLoader(), load = u => new Promise((ok, no) => L.load(u, ok, undefined, no));
  const [gw, gc] = await Promise.all([load('woman.glb'), load('cat.glb')]);
  woman.root = fitModel(gw.scene, WOMAN_H); scene.add(woman.root); mapBones(woman);
  if (gw.animations?.length) { woman.mixer = new THREE.AnimationMixer(gw.scene); gw.animations.forEach(c => woman.clips[c.name] = c); }
  cat.root = fitModel(gc.scene, CAT_H); scene.add(cat.root); mapBones(cat);
  shadowW = blob(.42); shadowC = blob(.3); scene.add(shadowW, shadowC);
  // Ромбик: шестигранная двойная пирамида, крутится вокруг вертикальной оси
  const geo = new THREE.ConeGeometry(.085, .15, 6, 1), top = new THREE.Mesh(geo), bot = new THREE.Mesh(geo); top.position.y = .075; bot.rotation.x = Math.PI; bot.position.y = -.075;
  romb = new THREE.Group(); romb.add(top, bot);
  const mat = new THREE.MeshStandardMaterial({ color: 0x3fdc4f, emissive: 0x1fa52e, emissiveIntensity: .9, roughness: .25, metalness: 0, flatShading: true, transparent: true, opacity: .93 }); top.material = bot.material = mat;
  scene.add(romb);
  self.scene3dInfo = { bones: Object.keys(woman.bones), all: [], clips: Object.keys(woman.clips), catBones: Object.keys(cat.bones) };
  woman.root.traverse(o => o.isBone && self.scene3dInfo.all.push(o.name));
}

function frame() {
  raf = requestAnimationFrame(frame); const now = self.scene3dTime ?? clock.getElapsedTime(), t = now - t0;
  // Хозяйка: идёт из глубины комнаты 3,2 с, потом стоит, дышит и переминается
  const A = ground(...P.womanFrom), B = ground(...P.womanTo), W = 3.2, k = walkIn ? Math.min(1, Math.max(0, t / W)) : 1, ke = walkIn ? ease(k) : 1;
  const pos = A.lerp(B, ke), moving = walkIn && k < 1, sp = moving ? Math.sin(k * Math.PI) : 0;   // sp — насколько «в шаге»
  const ph = k * Math.PI * 2 * 4, s = Math.sin(ph), c = Math.cos(ph);                             // четыре полных шага
  const idle = now * 1.1, br = Math.sin(now * 1.7);
  woman.root.position.copy(pos); woman.root.position.y = moving ? Math.abs(c) * .018 * sp : 0;
  woman.root.rotation.y = lerp(.12, -.42, ke);                                                   // в конце разворачивается к коту
  const shift = moving ? 0 : Math.sin(idle * .6) * .035;                                         // переминается с ноги на ногу
  bend(woman, 'hips', Z, moving ? s * .04 * sp : shift); bend(woman, 'spine', Z, moving ? -s * .03 * sp : -shift * .8);
  bend(woman, 'chest', X, br * .012);
  const look = moving ? 0 : ease(walkIn ? (t - W) / 1.2 : 1); bend(woman, 'head', X, look * (.16 + Math.sin(idle * .5) * .04), Y, look * .3);   // встав, смотрит вниз на кота
  bend(woman, 'lUp', X, -s * .5 * sp, Z, shift * .3); bend(woman, 'rUp', X, s * .5 * sp, Z, shift * .3);
  const kl = Math.max(0, c) * 1.0 * sp, kr = Math.max(0, -c) * 1.0 * sp;                           // колено сгибается, когда нога идёт вперёд
  bend(woman, 'lKnee', X, kl); bend(woman, 'rKnee', X, kr); bend(woman, 'lFoot', X, -kl * .35); bend(woman, 'rFoot', X, -kr * .35);
  const down = .5, sw = moving ? .5 * sp : 0;                                                    // из А-позы опускаем руки вдоль тела, при ходьбе машут в противоход ногам
  bend(woman, 'lArm', Z, -down, X, s * sw + br * .015); bend(woman, 'rArm', Z, down, X, -s * sw - br * .015);
  bend(woman, 'lElbow', X, -(.2 + Math.max(0, s) * .55 * sp)); bend(woman, 'rElbow', X, -(.2 + Math.max(0, -s) * .55 * sp));
  shadowW.position.set(pos.x, .004, pos.z);
  // Кот: подбегает прыжками за 2 с и садится; дальше дышит и поворачивается к хозяйке
  const C0 = ground(...P.catFrom), C1 = ground(...P.catTo), ck = walkIn ? Math.min(1, Math.max(0, t / 2)) : 1, cp = C0.lerp(C1, ease(ck)), hop = ck < 1 ? Math.abs(Math.sin(ck * Math.PI * 3.5)) : 0;
  cat.root.position.set(cp.x, hop * .09, cp.z); cat.root.rotation.y = lerp(.9, .35, ease(ck)) + (ck < 1 ? 0 : Math.sin(now * .7) * .07);
  cat.root.rotation.z = ck < 1 ? Math.sin(ck * Math.PI * 7) * .06 : 0; const cb = 1 + (ck < 1 ? hop * .05 : Math.sin(now * 2.2) * .012); cat.root.scale.set(1 / Math.sqrt(cb), cb, 1 / Math.sqrt(cb));
  shadowC.position.set(cp.x, .004, cp.z); shadowC.scale.setScalar(1 - hop * .3);
  romb.position.set(cp.x, CAT_H + .22 + hop * .09 + Math.sin(now * 2) * .012, cp.z); romb.rotation.y = now * 1.75;
  renderer.render(scene, camera);
}
function sync() {
  const s = self.p3; if (!s || !s.on) { stop(); return }
  (ready ||= build().catch(e => { console.error('3D-сцена не собралась', e); ready = null; throw e })).then(() => {
    const q = self.p3; if (!q || !q.on) return; const b = q.box;
    if (canvas.parentNode !== b) b.appendChild(canvas);
    renderer.setSize(b.clientWidth, b.clientHeight, false); canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
    if (q.fresh) { q.fresh = 0; walkIn = !!q.walk; t0 = self.scene3dTime ?? clock.getElapsedTime(); b.classList.add('on') }
    if (!raf) frame();
  }).catch(() => {});
}
function stop() { if (raf) cancelAnimationFrame(raf); raf = 0 }
self.scene3d = { sync, stop }; sync();
