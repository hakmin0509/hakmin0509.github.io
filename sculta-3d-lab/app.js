/* 스컬타 3D 스튜디오 (Sculta 3D Lab) — 앱 로직
   호스팅 페이지: export function boot(deps) 를 import 해서 호출
   PC 단독 HTML:  'export ' 를 떼고 인라인한 뒤 boot(deps) 호출 */

const fmt = (n, d = 2) => String(Number(Number(n).toFixed(d)));

const ICONS = {
  mug: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 7.5h11v8.2a4.3 4.3 0 0 1-4.3 4.3H8.8a4.3 4.3 0 0 1-4.3-4.3V7.5Z"/><path d="M15.5 9.6h2.1a2.7 2.7 0 0 1 0 5.4h-2.1"/><path d="M8 4.4v1.4M11.8 3.6v2.2"/></svg>',
  flange: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="3.1"/><circle cx="12" cy="6.1" r="1" fill="currentColor" stroke="none"/><circle cx="12" cy="17.9" r="1" fill="currentColor" stroke="none"/><circle cx="6.1" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="17.9" cy="12" r="1" fill="currentColor" stroke="none"/></svg>',
  stand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8.4" y="3" width="7.6" height="12.4" rx="1.7" transform="rotate(17 12.2 9.2)"/><path d="M4.2 20h15.6"/><path d="M9.4 15.6h5.4"/></svg>',
  clip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.1 5.7A7.6 7.6 0 1 0 14.9 5.7"/><circle cx="12" cy="13.2" r="2.4"/><path d="M3 20.6h18"/></svg>',
  sign: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.8" y="6.4" width="18.4" height="11.2" rx="2.6"/><path d="M6.6 14.2 8.8 10l2.2 4.2M7.3 12.9h3"/><path d="M13.6 14.2V10l2.5 4.2V10"/></svg>',
  hex: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.8 19.9 7.4v9.2L12 21.2 4.1 16.6V7.4L12 2.8Z"/><path d="M12 6.9l4.1 2.3v4.6L12 16.1l-4.1-2.3V9.2L12 6.9Z"/></svg>'
};

/* ───────────────────────── 프리셋 6종 ───────────────────────── */
const PRESETS = [
  {
    id: 'mug',
    name: '손잡이 머그컵',
    tag: 'cyl | shell | add(arc_tube)',
    icon: 'mug',
    params: [
      { key: 'd', label: '컵 지름', min: 60, max: 100, step: 1, value: 80 },
      { key: 'h', label: '높이', min: 70, max: 120, step: 1, value: 95 },
      { key: 't', label: '벽 두께', min: 2.5, max: 5, step: 0.5, value: 3.5 },
      { key: 'hr', label: '손잡이 굵기', min: 5, max: 8, step: 0.5, value: 7.5 }
    ],
    build(v) {
      const r = v.d / 2;
      const cx = +(r - v.t / 2).toFixed(2);
      const rx = Math.round(v.d * 0.4);
      const rz = Math.round(v.h * 0.34);
      const cz = Math.round(v.h * 0.52);
      return `units("mm")
# 손잡이 머그컵 — cyl | shell | add(arc_tube)
mug = cyl(${fmt(r)}, ${fmt(v.h)}, z0=0)
  | shell(${fmt(v.t)}, open_top=true)
  | add(arc_tube(center=(${fmt(cx)}, 0, ${cz}), rx=${rx}, rz=${rz}, start=-90, end=90, r=${fmt(v.hr)}))
  | mat("ceramic", color=(0.93, 0.9, 0.84), roughness=0.3)
`;
    }
  },
  {
    id: 'flange',
    name: '볼트 플랜지',
    tag: 'box | cut(cyl)',
    icon: 'flange',
    params: [
      { key: 'w', label: '가로', min: 60, max: 140, step: 1, value: 90 },
      { key: 'h', label: '세로', min: 40, max: 90, step: 1, value: 50 },
      { key: 't', label: '두께', min: 6, max: 20, step: 1, value: 10 }
    ],
    build(v) {
      const boreR = +(v.h * 0.15).toFixed(2);
      const bx = +(v.w / 2 - 11).toFixed(1);
      const by = +(v.h / 2 - 11).toFixed(1);
      const ch = v.t + 20;
      const bev = Math.min(2.5, Math.round(v.t * 0.2 * 10) / 10);
      return `units("mm")
# 볼트 구멍 플랜지 — box | cut(cyl)
flange = box(${v.w}, ${v.h}, ${v.t}, z0=0)
  | cut(cyl(${fmt(boreR)}, ${ch}, z0=-10))
  | cut(cyl(2.2, ${ch}, z0=-10), at=[(${-bx}, ${-by}, 0), (${-bx}, ${by}, 0), (${bx}, ${-by}, 0), (${bx}, ${by}, 0)])
  | bevel(vertical, ${fmt(bev)})
  | mat("steel", color=(0.5, 0.57, 0.68), metallic=0.85, roughness=0.32)
`;
    }
  },
  {
    id: 'stand',
    name: '폰·명함 거치대',
    tag: 'extrude2d | bevel',
    icon: 'stand',
    params: [
      { key: 'w', label: '폭', min: 60, max: 120, step: 2, value: 90 },
      { key: 'd', label: '받침 깊이', min: 85, max: 120, step: 1, value: 95 },
      { key: 'h', label: '등받이 높이', min: 55, max: 100, step: 1, value: 78 },
      { key: 'lip', label: '앞턱 높이', min: 12, max: 30, step: 1, value: 20 }
    ],
    build(v) {
      const half = v.d / 2, bt = 8, lipT = 9, sb = 10;
      const lean = Math.round(v.h * 0.31);
      const pts = [
        [-half, 0], [half, 0], [half - lean, bt], [half, v.h], [half - sb, v.h],
        [half - lean - sb, bt], [-half + lipT, bt], [-half + lipT, v.lip], [-half, v.lip]
      ];
      const p = pts.map(([x, y]) => `(${fmt(x)}, ${fmt(y)})`).join(', ');
      return `units("mm")
# 폰·명함 거치대 — 옆단면을 extrude2d로 세워 출력
_profile = [${p}]
stand = extrude2d(_profile, 0, ${v.w})
  | rot(0, -90, 0) | rot(90, 0, 0)
  | bevel(horizontal, 1.5) | move(${v.w / 2}, 0, 0)
  | mat("walnut", color=(0.17, 0.07, 0.03), roughness=0.55)
`;
    }
  },
  {
    id: 'clip',
    name: '케이블 클립',
    tag: 'circle2d → extrude2d',
    icon: 'clip',
    params: [
      { key: 'd', label: '케이블 지름', min: 6, max: 16, step: 0.5, value: 14 },
      { key: 'wall', label: '클립 벽 두께', min: 2.5, max: 5, step: 0.5, value: 3.8 },
      { key: 'n', label: '클립 개수', min: 2, max: 4, step: 1, value: 3 }
    ],
    build(v) {
      const ir = v.d / 2;
      const or = +(ir + v.wall).toFixed(2);
      const slot = +(ir * 1.05).toFixed(2);
      const rectH = +(or + 4).toFixed(2);
      const rectY = +(or / 2).toFixed(2);
      const thick = 14;
      const zlift = +(or + 2).toFixed(2);
      const spacing = +(2 * or + 6).toFixed(2);
      const n = Math.round(v.n);
      const xs = [];
      for (let i = 0; i < n; i++) xs.push(+(((i - (n - 1) / 2) * spacing)).toFixed(2));
      const baseW = +(spacing * (n - 1) + 2 * or + 16).toFixed(1);
      const at = xs.map((x) => `(${x}, 0, 0)`).join(', ');
      return `units("mm")
# 케이블 정리 클립 — C자 링을 받침판 위에 결합
_ring2d = circle2d(${or}) | cut2d(circle2d(${fmt(ir)})) | cut2d(rect2d(${slot}, ${rectH}, at=(0, ${rectY})))
_ring = extrude2d(_ring2d, 0, ${thick}) | rot(90, 0, 0) | move(0, 0, ${zlift})
clip = box(${baseW}, 30, 6, z0=0) | bevel(vertical, 1.5) | add(_ring, at=[${at}])
  | mat("tangerine", color=(0.89, 0.22, 0.02), roughness=0.4)
`;
    }
  },
  {
    id: 'sign',
    name: '미니 명패',
    tag: 'text3d 엠보싱',
    icon: 'sign',
    text: { label: '명패 문구 (영문·숫자)', value: 'HOUSE ON', maxlength: 14 },
    params: [
      { key: 'size', label: '글자 높이', min: 10, max: 24, step: 1, value: 16 },
      { key: 'th', label: '판 두께', min: 4, max: 10, step: 1, value: 6 },
      { key: 'emboss', label: '글자 돌출', min: 2, max: 6, step: 0.5, value: 4 },
      { key: 'margin', label: '판 여백', min: 12, max: 30, step: 1, value: 18 }
    ],
    build(v, txt) {
      const text = cleanSignText(txt) || 'HOUSE ON';
      const plateW = Math.round(0.86 * v.size * text.length + 2 * v.margin);
      const plateH = Math.round(v.size + 2 * v.margin);
      const bev = Math.max(2, Math.min(6, Math.round(v.margin * 0.25)));
      const depth = +(v.emboss + 2).toFixed(1);
      const z0 = +(v.th - 2).toFixed(1);
      return `units("mm")
# 하우스온 스타일 미니 명패 — text3d 글자를 판 위에 엠보싱
_plate = box(${plateW}, ${plateH}, ${v.th}, z0=0) | bevel(vertical, ${bev})
_letters = text3d("${text}", height=${v.size}, depth=${depth})
sign = _plate | add(_letters, at=(0, 0, ${z0}))
  | mat("slate", color=(0.045, 0.06, 0.095), metallic=0.35, roughness=0.42)
`;
    }
  },
  {
    id: 'hex',
    name: '육각 펜 꽂이',
    tag: 'extrude2d | cut',
    icon: 'hex',
    params: [
      { key: 'af', label: '육각 외경 (평면 간)', min: 60, max: 100, step: 2, value: 84 },
      { key: 'h', label: '높이', min: 70, max: 130, step: 2, value: 100 },
      { key: 'wall', label: '벽 두께', min: 2.5, max: 5, step: 0.5, value: 3.5 },
      { key: 'floor', label: '바닥 두께', min: 3, max: 10, step: 1, value: 6 }
    ],
    build(v) {
      const c30 = Math.cos(Math.PI / 6);
      const R = +(v.af / 2 / c30).toFixed(2);
      const Ri = +(R - v.wall / c30).toFixed(2);
      const bev = +Math.min(1.2, v.wall * 0.35).toFixed(2);
      return `units("mm")
# 육각 펜·공구 꽂이 — 육각 기둥을 extrude2d로 세우고 비우기
_outer = [(${R}*cos(rad(i*60+30)), ${R}*sin(rad(i*60+30))) for i in range(6)]
_inner = [(${Ri}*cos(rad(i*60+30)), ${Ri}*sin(rad(i*60+30))) for i in range(6)]
holder = extrude2d(_outer, 0, ${v.h}) | cut(extrude2d(_inner, ${v.floor}, ${v.h + 5})) | bevel(top_rim, ${bev})
  | mat("sage", color=(0.19, 0.35, 0.27), roughness=0.5)
`;
    }
  }
];

function cleanSignText(s) {
  return String(s || '').toUpperCase().replace(/[^A-Z0-9 .\-&]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
}

const UNIT_MM = { mm: 1, cm: 10, m: 1000, um: 0.001, in: 25.4, ft: 304.8 };
const EXPORTS = {
  stl: { mime: 'model/stl' },
  glb: { mime: 'model/gltf-binary' },
  obj: { mime: 'text/plain;charset=utf-8' },
  svg: { mime: 'image/svg+xml;charset=utf-8' }
};

export async function boot(deps) {
  const { THREE, OrbitControls, GLTFLoader, RoomEnvironment, Sculta, wasm } = deps;
  const $ = (id) => document.getElementById(id);
  const el = {
    code: $('code'), fileName: $('fileName'), runBtn: $('runBtn'), runState: $('runState'),
    resetBtn: $('resetBtn'), presetList: $('presetList'), paramList: $('paramList'),
    textParam: $('textParam'), signText: $('signText'), textParamLabel: $('textParamLabel'),
    vpPreset: $('vpPreset'), vpDims: $('vpDims'), vpLoading: $('vpLoading'), vpLoadingText: $('vpLoadingText'),
    statusRow: $('statusRow'), metrics: $('metrics'), metricsNote: $('metricsNote'), errorBox: $('errorBox'),
    toast: $('toast'), themeBtn: $('themeBtn'), engineBadge: $('engineBadge'), engineBadgeText: $('engineBadgeText'),
    autoBtn: $('autoBtn'), viewport: $('viewport')
  };

  const state = {
    presetId: 'mug',
    values: {},
    texts: {},
    engine: null,
    ready: false,
    seq: 0,
    lastGood: null
  };
  for (const p of PRESETS) {
    state.values[p.id] = {};
    for (const q of p.params) state.values[p.id][q.key] = q.value;
    state.texts[p.id] = p.text ? p.text.value : '';
  }
  const presetById = (id) => PRESETS.find((p) => p.id === id) || PRESETS[0];

  /* ───────────── 테마 ───────────── */
  let theme = 'dark';
  try { theme = localStorage.getItem('sculta-theme') || 'dark'; } catch (e) { /* file:// 등 */ }
  function applyTheme(t) {
    theme = t === 'light' ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('sculta-theme', theme); } catch (e) { /* ignore */ }
    el.themeBtn.setAttribute('aria-label', theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환');
    el.themeBtn.title = theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환';
    if (viewer) viewer.syncTheme();
  }
  el.themeBtn.addEventListener('click', () => applyTheme(theme === 'dark' ? 'light' : 'dark'));

  /* ───────────── 3D 뷰어 (Three.js) ───────────── */
  const viewer = createViewer();
  function createViewer() {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.setAttribute('aria-hidden', 'true');
    el.viewport.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    if ('environmentIntensity' in scene) scene.environmentIntensity = 0.72;

    const camera = new THREE.PerspectiveCamera(34, 1, 0.01, 200);
    camera.position.set(2.6, 2.1, 3.2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.rotateSpeed = 0.85;
    controls.zoomSpeed = 0.9;
    controls.panSpeed = 0.7;
    controls.minDistance = 0.7;
    controls.maxDistance = 24;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.15;
    controls.target.set(0, 1, 0);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x3a4658, 0.45));
    const key = new THREE.DirectionalLight(0xffffff, 2.05);
    key.position.set(3.6, 6.4, 4.4);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 22;
    key.shadow.camera.left = -4;
    key.shadow.camera.right = 4;
    key.shadow.camera.top = 4;
    key.shadow.camera.bottom = -4;
    key.shadow.bias = -0.0008;
    key.shadow.radius = 5;
    key.shadow.normalBias = 0.02;
    key.target.position.set(0, 0.8, 0);
    scene.add(key, key.target);
    const fill = new THREE.DirectionalLight(0xbfd6ff, 0.5);
    fill.position.set(-5, 2.6, 3.2);
    scene.add(fill);
    const rim = new THREE.DirectionalLight(0xffd2a6, 0.85);
    rim.position.set(-2.6, 3.6, -6);
    scene.add(rim);

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.3 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.003;
    ground.receiveShadow = true;
    scene.add(ground);

    const grid = new THREE.GridHelper(6, 24, 0x33465c, 0x243140);
    grid.material.transparent = true;
    grid.material.opacity = 0.5;
    grid.material.depthWrite = false;
    scene.add(grid);

    const clayMat = new THREE.MeshStandardMaterial({ color: 0xd6dbe2, roughness: 0.8, metalness: 0.04 });
    const wireMat = new THREE.MeshBasicMaterial({ color: 0xff8a3d, wireframe: true, transparent: true, opacity: 0.9 });
    const wireMatDark = new THREE.MeshBasicMaterial({ color: 0xe0650c, wireframe: true, transparent: true, opacity: 0.88 });
    const loader = new GLTFLoader();

    let root = null;
    let meshes = [];
    let mode = 'pbr';
    let viewH = 2;
    let normSize = new THREE.Vector3(1.2, 1.2, 1.2);
    let hasModel = false;

    function disposeCurrent() {
      if (!root) return;
      scene.remove(root);
      root.traverse((o) => {
        if (o.isMesh && o.geometry) o.geometry.dispose();
      });
      root = null;
      meshes = [];
    }

    function applyMode() {
      for (const it of meshes) {
        if (mode === 'pbr') it.mesh.material = it.orig;
        else if (mode === 'clay') it.mesh.material = clayMat;
        else it.mesh.material = theme === 'light' ? wireMatDark : wireMat;
        it.mesh.castShadow = mode !== 'wire';
        it.mesh.receiveShadow = mode !== 'wire';
      }
    }

    function setMode(m) { mode = m; applyMode(); }

    function fit() {
      const target = new THREE.Vector3(0, viewH * 0.48, 0);
      controls.target.copy(target);
      const radius = 0.5 * Math.hypot(normSize.x, normSize.y, normSize.z);
      const dist = (radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2))) * 1.02;
      const dir = new THREE.Vector3(1, 0.72, 1.22).normalize();
      camera.position.copy(target).addScaledVector(dir, dist);
      camera.near = Math.max(0.01, dist / 100);
      camera.far = dist * 30;
      camera.updateProjectionMatrix();
      controls.minDistance = 0.55;
      controls.maxDistance = Math.max(6, dist * 3.4);
      controls.update();
    }

    function showGlb(buf, opts = {}) {
      const ab = buf instanceof ArrayBuffer ? buf : buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
      loader.parse(ab, '', (gltf) => {
        const obj = gltf.scene || (gltf.scenes && gltf.scenes[0]);
        if (!obj) return;
        disposeCurrent();
        obj.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(obj);
        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const s = 2 / maxDim;
        root = new THREE.Group();
        root.add(obj);
        root.scale.setScalar(s);
        root.updateMatrixWorld(true);
        const box2 = new THREE.Box3().setFromObject(root);
        const c = box2.getCenter(new THREE.Vector3());
        root.position.set(-c.x, -box2.min.y, -c.z);
        root.updateMatrixWorld(true);
        viewH = (box2.max.y - box2.min.y) || 1.2;
        normSize.set(box2.max.x - box2.min.x, viewH, box2.max.z - box2.min.z);
        scene.add(root);
        meshes = [];
        obj.traverse((o) => {
          if (o.isMesh) {
            o.castShadow = true;
            o.receiveShadow = true;
            o.frustumCulled = false;
            meshes.push({ mesh: o, orig: o.material });
          }
        });
        applyMode();
        const first = !hasModel;
        hasModel = true;
        if (opts.fit || first) {
          controls.autoRotate = true;
          el.autoBtn.setAttribute('aria-pressed', 'true');
          fit();
        } else {
          controls.target.set(0, viewH * 0.48, 0);
          controls.update();
        }
        el.vpLoading.classList.add('hidden');
      }, (err) => {
        console.warn('GLB parse failed', err);
      });
    }

    function setView(v) {
      const t = controls.target.clone();
      const dist = camera.position.distanceTo(t) || 5;
      const dirs = { iso: [1, 0.72, 1.22], front: [0, 0.1, 1.5], right: [1.5, 0.1, 0], top: [0.001, 1.6, 0.001] };
      const d = new THREE.Vector3(...(dirs[v] || dirs.iso)).normalize();
      camera.position.copy(t).addScaledVector(d, dist);
      controls.update();
    }

    function syncTheme() {
      const cs = getComputedStyle(document.documentElement);
      const c1 = (cs.getPropertyValue('--vp-grid') || '#243140').trim();
      const c2 = (cs.getPropertyValue('--vp-grid-2') || '#33465c').trim();
      const g = new THREE.GridHelper(6, 24, new THREE.Color(c2), new THREE.Color(c1));
      g.material.transparent = true;
      g.material.opacity = theme === 'light' ? 0.65 : 0.5;
      g.material.depthWrite = false;
      scene.remove(grid);
      if (grid.geometry) grid.geometry.dispose();
      if (grid.material) grid.material.dispose();
      grid.geometry = g.geometry;
      grid.material = g.material;
      scene.add(grid);
      ground.material.opacity = theme === 'light' ? 0.16 : 0.3;
      applyMode();
    }

    function resize() {
      const w = el.viewport.clientWidth;
      const h = el.viewport.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(resize).observe(el.viewport);
    window.addEventListener('resize', resize);
    resize();

    renderer.setAnimationLoop(() => {
      controls.update();
      renderer.render(scene, camera);
    });

    controls.addEventListener('start', () => {
      // 사용자가 직접 회전·확대를 시작하면 자동 회전은 잠시 멈춘다
      if (controls.autoRotate) {
        controls.autoRotate = false;
        el.autoBtn.setAttribute('aria-pressed', 'false');
      }
    });

    return {
      showGlb, setMode, setView, fit, resize, syncTheme,
      zoom(factor) {
        const t = controls.target.clone();
        const d = camera.position.clone().sub(t).multiplyScalar(factor);
        camera.position.copy(t).add(d);
        controls.update();
      },
      setAutoRotate(on) { controls.autoRotate = !!on; },
      getMode: () => mode,
      getCamera: () => ({ pos: camera.position.toArray(), target: controls.target.toArray(), autoRotate: controls.autoRotate }),
      getMeshCount: () => meshes.length
    };
  }

  /* ───────────── 뷰포트 도구 버튼 ───────────── */
  document.querySelectorAll('.vp-tools [data-mode]').forEach((b) => {
    b.addEventListener('click', () => {
      viewer.setMode(b.dataset.mode);
      document.querySelectorAll('.vp-tools [data-mode]').forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    });
  });
  document.querySelectorAll('.view-btns [data-view]').forEach((b) => {
    b.addEventListener('click', () => {
      viewer.setView(b.dataset.view);
      viewer.setAutoRotate(false);
      el.autoBtn.setAttribute('aria-pressed', 'false');
      document.querySelectorAll('.view-btns [data-view]').forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    });
  });
  el.autoBtn.addEventListener('click', () => {
    const on = el.autoBtn.getAttribute('aria-pressed') !== 'true';
    viewer.setAutoRotate(on);
    el.autoBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
  });

  /* ───────────── 프리셋·슬라이더 UI ───────────── */
  function renderPresets() {
    el.presetList.innerHTML = '';
    for (const p of PRESETS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'preset';
      b.dataset.preset = p.id;
      b.title = p.name;
      b.setAttribute('aria-pressed', p.id === state.presetId ? 'true' : 'false');
      b.innerHTML = `<span class="p-ico">${ICONS[p.icon] || ''}</span><span class="p-name">${p.name}</span><span class="p-tag">${p.tag}</span>`;
      b.addEventListener('click', () => selectPreset(p.id));
      el.presetList.appendChild(b);
    }
  }

  function renderParams() {
    const p = presetById(state.presetId);
    const vals = state.values[p.id];
    el.paramList.innerHTML = '';
    for (const q of p.params) {
      const row = document.createElement('div');
      row.className = 'param';
      const id = `rng-${p.id}-${q.key}`;
      row.innerHTML = `<div class="param-head"><label for="${id}">${q.label}</label><output for="${id}">${fmt(vals[q.key], 1)}<em>mm</em></output></div>` +
        `<input type="range" id="${id}" data-key="${q.key}" min="${q.min}" max="${q.max}" step="${q.step}" value="${vals[q.key]}" aria-label="${q.label} (mm)">` +
        `<div class="param-range"><span>${q.min}</span><span>${q.max}</span></div>`;
      const input = row.querySelector('input');
      const out = row.querySelector('output');
      const paint = () => {
        const pct = ((input.value - q.min) / (q.max - q.min)) * 100;
        input.style.setProperty('--fill', pct + '%');
      };
      paint();
      input.addEventListener('input', () => {
        vals[q.key] = parseFloat(input.value);
        out.innerHTML = `${fmt(vals[q.key], 1)}<em>${q.unit || 'mm'}</em>`;
        paint();
        syncCodeFromPreset();
        scheduleRun(90);
      });
      el.paramList.appendChild(row);
    }
    if (p.text) {
      el.textParam.hidden = false;
      el.textParamLabel.textContent = p.text.label;
      el.signText.maxLength = p.text.maxlength || 14;
      el.signText.value = state.texts[p.id] || '';
    } else {
      el.textParam.hidden = true;
    }
  }

  el.signText.addEventListener('input', () => {
    const p = presetById(state.presetId);
    if (!p.text) return;
    const clean = String(el.signText.value || '').toUpperCase().replace(/[^A-Z0-9 .\-&]/g, '').slice(0, p.text.maxlength || 14);
    if (clean !== el.signText.value) el.signText.value = clean;
    state.texts[p.id] = clean;
    syncCodeFromPreset();
    scheduleRun(350);
  });

  function syncCodeFromPreset() {
    const p = presetById(state.presetId);
    el.code.value = p.build(state.values[p.id], state.texts[p.id]);
    el.fileName.textContent = `${p.id}.sculta`;
  }

  function selectPreset(id, opts = {}) {
    const p = presetById(id);
    state.presetId = p.id;
    el.presetList.querySelectorAll('.preset').forEach((b) => b.setAttribute('aria-pressed', b.dataset.preset === p.id ? 'true' : 'false'));
    el.vpPreset.textContent = p.name;
    renderParams();
    syncCodeFromPreset();
    state.fitNext = opts.fit !== false;
    runNow();
  }

  el.resetBtn.addEventListener('click', () => {
    const p = presetById(state.presetId);
    for (const q of p.params) state.values[p.id][q.key] = q.value;
    if (p.text) state.texts[p.id] = p.text.value;
    renderParams();
    syncCodeFromPreset();
    runNow();
  });

  /* ───────────── 실행 ───────────── */
  let runTimer = null;
  function scheduleRun(delay = 450) {
    clearTimeout(runTimer);
    setRunState('입력 중…', '');
    runTimer = setTimeout(() => runNow(), delay);
  }
  function setRunState(text, cls) {
    el.runState.textContent = text;
    el.runState.className = 'run-state' + (cls ? ' ' + cls : '');
  }
  function parseUnit(text) {
    const m = /unit=([a-z]+)/i.exec(text || '');
    const u = m ? m[1].toLowerCase() : 'm';
    return { name: u, factor: UNIT_MM[u] || 1000 };
  }
  const roundDim = (v) => (Math.abs(v) >= 100 ? Math.round(v) : Math.round(v * 100) / 100);
  const fmtDim = (v) => { const r = roundDim(v); return Number.isInteger(r) ? String(r) : String(r); };

  async function runNow() {
    clearTimeout(runTimer);
    if (!state.engine) return;
    const code = el.code.value;
    const seq = ++state.seq;
    setRunState('실행 중…', '');
    let session = null;
    const t0 = performance.now();
    try {
      session = state.engine.createSession();
      const obs = session.eval(code, { strict: true, dialect: 'pipe' });
      const names = Object.keys(obs.parts || {});
      if (!names.length) throw new Error('만들어진 파트가 없습니다. `이름 = ...` 처럼 모델을 정의하세요.');
      const part = names[names.length - 1];
      const inv = obs.parts[part];
      const unit = parseUnit(obs.text);
      let glb = null;
      try { glb = session.exportBytes('glb', { part }); } catch (e) { /* 뷰포트 갱신만 건너뜀 */ }
      const ms = performance.now() - t0;
      if (seq !== state.seq) return;
      state.lastGood = { part, inv, unit, code, ms, parts: names.length, warnings: obs.warnings || [] };
      renderResult(state.lastGood);
      if (glb) viewer.showGlb(glb, { fit: !!state.fitNext });
      state.fitNext = false;
      setRunState(`OK · ${ms.toFixed(1)} ms`, 'ok');
    } catch (err) {
      const ms = performance.now() - t0;
      if (seq !== state.seq) return;
      showRunError(err, ms);
    } finally {
      try { session && session.free(); } catch (e) { /* ignore */ }
    }
  }

  function renderResult(d) {
    const inv = d.inv;
    const f = d.unit.factor;
    const dims = inv.size.map((v) => v * f);
    const mm3 = inv.volume * f * f * f;
    const mm2 = inv.surface_area * f * f;
    const wtOk = !!inv.watertight && inv.non_manifold_edges === 0 && inv.boundary_edges === 0;
    const chips = [
      wtOk
        ? `<span class="chip good">Watertight 통과</span>`
        : `<span class="chip bad">Watertight 불량 · NM ${inv.non_manifold_edges} · B ${inv.boundary_edges}</span>`,
      `<span class="chip accent">실행 ${d.ms.toFixed(1)} ms</span>`,
      `<span class="chip">부품 ${d.parts}개</span>`
    ];
    if (inv.genus > 0) chips.push(`<span class="chip">관통 구멍 ${inv.genus}</span>`);
    if (d.warnings && d.warnings.length) chips.push(`<span class="chip bad">경고 ${d.warnings.length}</span>`);
    el.statusRow.innerHTML = chips.join('');
    el.metrics.classList.remove('stale');
    el.metrics.innerHTML =
      `<div class="metric"><small>크기 (가로 × 세로 × 높이)</small><strong>${dims.map(fmtDim).join(' × ')}<span>mm</span></strong></div>` +
      `<div class="metric"><small>부피</small><strong>${(mm3 / 1000).toLocaleString('ko-KR', { maximumFractionDigits: 1 })}<span>cm³</span></strong></div>` +
      `<div class="metric"><small>표면적</small><strong>${(mm2 / 100).toLocaleString('ko-KR', { maximumFractionDigits: 1 })}<span>cm²</span></strong></div>` +
      `<div class="metric"><small>삼각형 · 정점</small><strong>${Math.round(inv.tris).toLocaleString('ko-KR')}<span>면 · ${Math.round(inv.verts).toLocaleString('ko-KR')} 정점</span></strong></div>`;
    el.metricsNote.textContent = `비다양체 모서리 ${inv.non_manifold_edges} · 열린 경계 ${inv.boundary_edges} · 종수 ${inv.genus} · 컴포넌트 ${inv.components}`;
    el.errorBox.hidden = true;
    el.errorBox.textContent = '';
    el.vpDims.textContent = `${dims.map(fmtDim).join(' × ')} mm · Watertight ${wtOk ? 'OK' : '불량'}`;
  }

  function showRunError(err, ms) {
    const msg = String((err && err.message) || err || '알 수 없는 오류');
    el.statusRow.innerHTML = `<span class="chip bad">실행 오류</span><span class="chip">실행 ${ms.toFixed(1)} ms</span>` +
      (state.lastGood ? `<span class="chip">이전 성공 모델 유지</span>` : '');
    el.metrics.classList.add('stale');
    if (!state.lastGood) {
      el.metrics.innerHTML = '';
      el.metricsNote.textContent = '';
    }
    el.errorBox.hidden = false;
    el.errorBox.textContent = '실행 오류 · ' + msg;
    setRunState(`오류 · ${ms.toFixed(1)} ms`, 'bad');
  }

  el.runBtn.addEventListener('click', () => runNow());
  el.code.addEventListener('input', () => scheduleRun(450));
  el.code.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      runNow();
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const s = el.code.selectionStart, en = el.code.selectionEnd;
      el.code.value = el.code.value.slice(0, s) + '  ' + el.code.value.slice(en);
      el.code.selectionStart = el.code.selectionEnd = s + 2;
      scheduleRun(450);
    }
  });

  /* ───────────── 내보내기 ───────────── */
  const toastTimer = { id: null };
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toastTimer.id);
    toastTimer.id = setTimeout(() => el.toast.classList.remove('show'), 3000);
  }
  function formatBytes(n) {
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
    return (n / 1024 / 1024).toFixed(2) + ' MB';
  }
  function downloadBlob(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  function exportName(fmt) {
    const lg = state.lastGood;
    let base = `sculta_${state.presetId}`;
    if (lg && lg.code === el.code.value) {
      const f = lg.unit.factor;
      const d = lg.inv.size.map((v) => Math.round(v * f));
      base += `_${d[0]}x${d[1]}x${d[2]}`;
    }
    return `${base}.${fmt}`;
  }
  async function exportFormat(fmt) {
    if (!state.engine) { toast('엔진을 아직 불러오는 중입니다'); return; }
    const info = EXPORTS[fmt];
    if (!info) return;
    let session = null;
    try {
      session = state.engine.createSession();
      const obs = session.eval(el.code.value, { strict: true, dialect: 'pipe' });
      const names = Object.keys(obs.parts || {});
      if (!names.length) throw new Error('내보낼 파트가 없습니다.');
      const part = names[names.length - 1];
      const bytes = session.exportBytes(fmt, { part });
      const blob = new Blob([bytes], { type: info.mime });
      const name = exportName(fmt);
      downloadBlob(blob, name);
      toast(`${fmt.toUpperCase()} 저장 완료 · ${name} · ${formatBytes(bytes.length)}`);
    } catch (err) {
      const msg = String((err && err.message) || err);
      el.errorBox.hidden = false;
      el.errorBox.textContent = '내보내기 오류 · ' + msg;
      toast(`${fmt.toUpperCase()} 내보내기 실패 — ${msg.split('\n')[0].slice(0, 60)}`);
    } finally {
      try { session && session.free(); } catch (e) { /* ignore */ }
    }
  }
  document.querySelectorAll('.export-btn').forEach((b) => b.addEventListener('click', () => exportFormat(b.dataset.format)));

  /* ───────────── 엔진 로딩 ───────────── */
  function setBadge(kind, text) {
    el.engineBadge.classList.remove('ok', 'bad');
    if (kind) el.engineBadge.classList.add(kind);
    el.engineBadgeText.textContent = text;
  }
  async function initEngine() {
    try {
      state.engine = await Sculta.loadSculta(wasm);
      state.ready = true;
      setBadge('ok', 'WASM 엔진 준비 완료');
      await runNow();
    } catch (err) {
      setBadge('bad', '엔진 로드 실패');
      el.vpLoadingText.textContent = '3D 엔진을 불러오지 못했습니다';
      el.vpLoading.querySelector('.spinner').style.display = 'none';
      el.errorBox.hidden = false;
      el.errorBox.textContent = '엔진 로드 실패 · ' + String((err && err.message) || err);
    }
  }

  /* ───────────── 시작 ───────────── */
  applyTheme(theme);
  renderPresets();
  selectPreset('mug', { fit: true });
  initEngine();

  // 테스트·디버그용 핸들 (UI에는 보이지 않음)
  window.__scultaApp = {
    state, presets: PRESETS, selectPreset, runNow, exportFormat, viewer, scheduleRun,
    currentCode: () => el.code.value,
    setParam(key, value) {
      const p = presetById(state.presetId);
      state.values[p.id][key] = value;
      renderParams();
      syncCodeFromPreset();
      return runNow();
    },
    setSignText(text) {
      state.texts.sign = text;
      if (state.presetId === 'sign') el.signText.value = text;
      syncCodeFromPreset();
      return runNow();
    }
  };
}
