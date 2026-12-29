/* =====================================================================
   에이지 원더스 3D — Three.js 고대 지중해 원탁 씬 (js/scene3d.js)
   - 원탁(트래버틴/대리석) + 황금빛 지중해 노을 스카이 돔
   - 중앙 시대(I/II/III) 엠블럼 & 손패 넘기기 방향 회전 링
   - 7대 고대 불가사의 로우폴리 3D 미니어처 (단계별 솟아오름)
   - 좌석별 도시 색깔 타일 스택, 좌석 Raycaster 클릭 → 도시 모달
   - 코인 포물선 비행 · 불가사의 스파크 · 군사 충돌 빔/방패 이펙트
   - 카메라 프리셋(내 도시 / 전체 원탁 / 이웃 비교) + 드래그·휠·핀치
   ===================================================================== */
const THREE_CDN = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';
const THREE_LOCAL = './vendor/three.module.min.js'; // js/ 기준 상대경로
const THREE_VERSION = '0.160.0';

const SEAT_R = 5.65;
const TABLE_R = 4.25;
const TABLE_TOP = 0.86;
const TILE_R = 3.12;
const TAU = Math.PI * 2;
const ROMAN = ['', 'I', 'II', 'III'];
const TILE_ORDER = ['brown', 'grey', 'blue', 'yellow', 'red', 'green', 'purple'];
const TILE_COLORS = {
  brown: 0x9a5f2c, grey: 0x8e99a6, blue: 0x2f6fd0, yellow: 0xe8b63a,
  red: 0xc4402f, green: 0x369a5c, purple: 0x8a56b8
};
const ACCENTS = [0xf3cf7a, 0x5aa9e6, 0xe06b5a, 0x67c58b, 0xb07de0, 0x51c8c8, 0xf0964a];
const FONT_KR = "'Noto Sans KR', 'Pretendard', 'Apple SD Gothic Neo', sans-serif";
const FONT_SERIF = "Georgia, 'Nanum Myeongjo', 'Noto Serif KR', serif";

let _THREE = null;
export async function loadThree(log) {
  if (_THREE) return _THREE;
  const sources = [THREE_CDN, THREE_LOCAL];
  for (let i = 0; i < sources.length; i++) {
    try {
      const m = await import(/* @vite-ignore */ sources[i]);
      if (m && m.WebGLRenderer) {
        _THREE = m;
        if (log) log(i === 0 ? 'three:cdn' : 'three:local', 'r' + m.REVISION);
        return _THREE;
      }
    } catch (e) { /* try next source */ }
  }
  throw new Error('three-load-failed');
}

function polar(theta, r) { return { x: Math.sin(theta) * r, z: Math.cos(theta) * r }; }
function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
function easeOutBack(t) { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }

/* =====================================================================
   Scene3D
   ===================================================================== */
export class Scene3D {
  constructor(canvas, hooks) {
    this.canvas = canvas;
    this.hooks = hooks || {};
    this.THREE = null;
    this.ready = false;
    this.failed = null;
    this.active = false;
    this.speed = 1;
    this.now = 0;
    this.age = 1;
    this.passDir = 'left';
    this.arrowSpin = -1;
    this.camPreset = 'overview';
    this.camTween = null;
    this.cam = { tx: 0, ty: 0.5, tz: 0.2, theta: 0, phi: 0.97, radius: 15.0 };
    this.seats = [];
    this.anims = [];
    this.sparks = [];
    this.flickers = [];
    this.spinners = [];
    this.counters = { turns: 0, stagesPopped: 0, tilesPopped: 0, coinFlights: 0, conflicts: 0, agesSet: 0 };
    this.state = null;
    this._raf = 0;
    this._last = 0;
    this._ptr = new Map();
    this._pinchDist = 0;
    this._downInfo = null;
    this._bound = false;
  }

  async init() {
    const THREE = await loadThree(this.hooks.onLog);
    this.THREE = THREE;
    // WebGL 지원 확인 (실패 시 예외 → ui3d 가 폴백 안내)
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: this.canvas, antialias: true, alpha: false,
        powerPreference: 'high-performance', preserveDrawingBuffer: false
      });
    } catch (e) {
      throw new Error('webgl-unavailable');
    }
    if (!renderer.getContext()) throw new Error('webgl-unavailable');
    this.renderer = renderer;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0xe08a55, 0.0062);

    this.camera = new THREE.PerspectiveCamera(44, 1, 0.1, 500);

    this._buildMaterials();
    this._buildLights();
    this._buildSky();
    this._buildTable();
    this.root = new THREE.Group();
    this.scene.add(this.root);

    this._bindEvents();
    this._resize();
    this.ready = true;
    this._startLoop();
    return this;
  }

  /* ---------- 재질 ---------- */
  _buildMaterials() {
    const THREE = this.THREE;
    const S = (o) => new THREE.MeshStandardMaterial(o);
    this.M = {
      stone: S({ color: 0xd6c39c, roughness: 0.9, metalness: 0.02 }),
      stoneLight: S({ color: 0xeadbbd, roughness: 0.84, metalness: 0.02 }),
      stoneDark: S({ color: 0xa89272, roughness: 0.92 }),
      marble: S({ color: 0xf2ead9, roughness: 0.55, metalness: 0.03 }),
      marbleLight: S({ color: 0xfbf5e8, roughness: 0.5, metalness: 0.03 }),
      gold: S({ color: 0xe7b64b, roughness: 0.3, metalness: 0.82, emissive: 0x3a2600, emissiveIntensity: 0.55 }),
      bronze: S({ color: 0x9c6b3c, roughness: 0.42, metalness: 0.72 }),
      bronzeDark: S({ color: 0x6d4a28, roughness: 0.52, metalness: 0.65 }),
      bronzeHi: S({ color: 0xd9a155, roughness: 0.32, metalness: 0.8, emissive: 0x2a1a04, emissiveIntensity: 0.4 }),
      brick: S({ color: 0xc79a63, roughness: 0.9 }),
      brickDark: S({ color: 0xa87c4a, roughness: 0.9 }),
      green: S({ color: 0x3d8a4f, roughness: 0.82 }),
      greenDark: S({ color: 0x2a6a3b, roughness: 0.85 }),
      water: S({ color: 0x6fc6e8, roughness: 0.2, metalness: 0.1, emissive: 0x1d6f96, emissiveIntensity: 0.6, transparent: true, opacity: 0.86 }),
      fire: S({ color: 0xffc266, roughness: 0.4, emissive: 0xff9a2a, emissiveIntensity: 2.4 }),
      dark: S({ color: 0x3a2e22, roughness: 0.9 }),
      dais: S({ color: 0xcbb28a, roughness: 0.88 }),
      floor: S({ color: 0x8a7660, roughness: 0.95 }),
      sea: S({ color: 0x1b4863, roughness: 0.3, metalness: 0.35, emissive: 0x0a2438, emissiveIntensity: 0.6 }),
      hill: new THREE.MeshBasicMaterial({ color: 0x33234f }),
      beamWarm: new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
    };
    this.tileMats = {};
    TILE_ORDER.forEach((c) => {
      this.tileMats[c] = S({
        color: TILE_COLORS[c], roughness: 0.45, metalness: 0.15,
        emissive: TILE_COLORS[c], emissiveIntensity: 0.55
      });
    });
    this.tileGeo = new THREE.BoxGeometry(0.2, 0.075, 0.2);
    this.trayTex = this._makeTrayTexture();
  }

  _makeTrayTexture() {
    const THREE = this.THREE;
    const cvs = document.createElement('canvas');
    cvs.width = 512; cvs.height = 132;
    const g = cvs.getContext('2d');
    g.clearRect(0, 0, 512, 132);
    // 둥근 우드 트레이
    g.fillStyle = 'rgba(58, 43, 30, 0.88)';
    g.beginPath();
    g.moveTo(18, 6); g.lineTo(494, 6); g.quadraticCurveTo(508, 6, 508, 20);
    g.lineTo(508, 112); g.quadraticCurveTo(508, 126, 494, 126);
    g.lineTo(18, 126); g.quadraticCurveTo(4, 126, 4, 112);
    g.lineTo(4, 20); g.quadraticCurveTo(4, 6, 18, 6);
    g.closePath(); g.fill();
    g.lineWidth = 4; g.strokeStyle = 'rgba(201, 161, 90, 0.75)'; g.stroke();
    // 7개 색상 슬롯
    TILE_ORDER.forEach((c, k) => {
      const cx = 256 + (k - 3) * (0.225 / 1.7) * 512;
      const col = '#' + TILE_COLORS[c].toString(16).padStart(6, '0');
      g.globalAlpha = 0.55;
      g.fillStyle = col;
      g.beginPath();
      if (g.roundRect) g.roundRect(cx - 25, 36, 50, 58, 8); else g.rect(cx - 25, 36, 50, 58);
      g.fill();
      g.globalAlpha = 0.95;
      g.lineWidth = 2.5; g.strokeStyle = col; g.stroke();
      g.globalAlpha = 1;
    });
    const tex = new THREE.CanvasTexture(cvs);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  /* ---------- 조명 ---------- */
  _buildLights() {
    const THREE = this.THREE;
    const hemi = new THREE.HemisphereLight(0xffd9b0, 0x2a2140, 0.85);
    this.scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffd2a0, 2.35);
    sun.position.set(6, 11, 7);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -9; sun.shadow.camera.right = 9;
    sun.shadow.camera.top = 9; sun.shadow.camera.bottom = -9;
    sun.shadow.camera.near = 1; sun.shadow.camera.far = 40;
    sun.shadow.bias = -0.0015;
    sun.shadow.normalBias = 0.035;
    this.scene.add(sun);
    this.sunLight = sun;
    const fill = new THREE.DirectionalLight(0x7f8dff, 0.45);
    fill.position.set(-8, 5, -7);
    this.scene.add(fill);
    const center = new THREE.PointLight(0xffb060, 18, 15, 2);
    center.position.set(0, 2.0, 0);
    this.scene.add(center);
  }

  /* ---------- 하늘 ---------- */
  _buildSky() {
    const THREE = this.THREE;
    const skyGeo = new THREE.SphereGeometry(240, 32, 20);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {
        top: { value: new THREE.Color(0x15235a) },
        mid: { value: new THREE.Color(0x7a3b6e) },
        horizon: { value: new THREE.Color(0xff9d5c) },
        low: { value: new THREE.Color(0x2a1830) },
        sunDir: { value: new THREE.Vector3(-0.28, 0.07, -1).normalize() }
      },
      vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: [
        'varying vec3 vDir; uniform vec3 top; uniform vec3 mid; uniform vec3 horizon; uniform vec3 low; uniform vec3 sunDir;',
        'void main(){',
        '  float h = normalize(vDir).y;',
        '  vec3 c = mix(horizon, mid, smoothstep(0.0, 0.26, h));',
        '  c = mix(c, top, smoothstep(0.20, 0.70, h));',
        '  c = mix(low, c, smoothstep(-0.10, 0.02, h));',
        '  float s = max(dot(normalize(vDir), sunDir), 0.0);',
        '  c += vec3(1.0, 0.60, 0.28) * pow(s, 14.0) * 0.5;',
        '  c += vec3(1.0, 0.82, 0.55) * pow(s, 200.0) * 1.3;',
        '  gl_FragColor = vec4(c, 1.0);',
        '  #include <tonemapping_fragment>',
        '  #include <colorspace_fragment>',
        '}'
      ].join('\n')
    });
    const sky = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(sky);

    // 별 (상단 반구)
    const starGeo = new THREE.BufferGeometry();
    const N = 220;
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const a = Math.random() * TAU;
      const y = 0.24 + Math.random() * 0.74;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      pos[i * 3] = Math.cos(a) * r * 225;
      pos[i * 3 + 1] = y * 225;
      pos[i * 3 + 2] = Math.sin(a) * r * 225;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xfff0d8, size: 0.9, sizeAttenuation: true, transparent: true, opacity: 0.7, fog: false, depthWrite: false }));
    this.scene.add(stars);

    // 지중해 바다 (먼 배경)
    const sea = new THREE.Mesh(new THREE.CircleGeometry(120, 48), this.M.sea);
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -0.08;
    this.scene.add(sea);

    // 원탁이 놓인 석조 테라스
    const terraceCanvas = document.createElement('canvas');
    terraceCanvas.width = 1024; terraceCanvas.height = 1024;
    const tg = terraceCanvas.getContext('2d');
    const tgrad = tg.createRadialGradient(512, 512, 60, 512, 512, 512);
    tgrad.addColorStop(0, '#c9b697');
    tgrad.addColorStop(0.72, '#b7a182');
    tgrad.addColorStop(0.93, '#9a8469');
    tgrad.addColorStop(1, '#7e6a52');
    tg.fillStyle = tgrad; tg.fillRect(0, 0, 1024, 1024);
    // 원형 석판 줄눈
    tg.strokeStyle = 'rgba(70,52,34,0.30)';
    for (let i = 1; i <= 6; i++) {
      tg.lineWidth = i === 6 ? 8 : 4;
      tg.beginPath(); tg.arc(512, 512, i * 82, 0, TAU); tg.stroke();
    }
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU;
      tg.lineWidth = 3;
      tg.beginPath(); tg.moveTo(512 + Math.cos(a) * 150, 512 + Math.sin(a) * 150); tg.lineTo(512 + Math.cos(a) * 500, 512 + Math.sin(a) * 500); tg.stroke();
    }
    const terraceTex = new THREE.CanvasTexture(terraceCanvas);
    terraceTex.colorSpace = THREE.SRGBColorSpace;
    terraceTex.anisotropy = 4;
    const terraceMat = new THREE.MeshStandardMaterial({ map: terraceTex, roughness: 0.92 });
    const terrace = new THREE.Mesh(new THREE.CylinderGeometry(8.6, 9.1, 0.22, 56), terraceMat);
    terrace.position.y = -0.05;
    terrace.receiveShadow = true;
    this.scene.add(terrace);
    const terraceRim = new THREE.Mesh(new THREE.TorusGeometry(8.62, 0.11, 8, 72), this.M.bronzeDark);
    terraceRim.rotation.x = Math.PI / 2;
    terraceRim.position.y = 0.06;
    this.scene.add(terraceRim);

    // 먼 섬·언덕 실루엣 (지평선)
    const hillGeo = new THREE.ConeGeometry(1, 1, 5);
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * TAU + 0.16;
      const d = 84 + (i % 4) * 9;
      const hgt = 5 + (i % 5) * 2.6;
      const hill = new THREE.Mesh(hillGeo, this.M.hill);
      hill.scale.set(13 + (i % 3) * 4, hgt, 10);
      hill.position.set(Math.sin(a) * d, hgt / 2 - 0.5, Math.cos(a) * d);
      hill.rotation.y = a;
      this.scene.add(hill);
    }
  }

  /* ---------- 원탁 ---------- */
  _buildTable() {
    const THREE = this.THREE;
    // 테이블 상판(원통)
    const sideMat = new THREE.MeshStandardMaterial({ color: 0x8a6b4a, roughness: 0.7, metalness: 0.15 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(TABLE_R - 0.03, TABLE_R * 0.93, 0.76, 56), sideMat);
    body.position.y = 0.45; // 상판(0.86) 아래로 0.03 낮춰 z-fighting 방지
    body.castShadow = true; body.receiveShadow = true;
    this.scene.add(body);

    // 테이블 상판 텍스처 (트래버틴 결 + 금테)
    const cvs = document.createElement('canvas');
    cvs.width = 1024; cvs.height = 1024;
    const g = cvs.getContext('2d');
    const grad = g.createRadialGradient(512, 512, 40, 512, 512, 512);
    grad.addColorStop(0, '#f4e5c6');
    grad.addColorStop(0.55, '#e6d2ac');
    grad.addColorStop(0.86, '#d2b98c');
    grad.addColorStop(1, '#9c7f55');
    g.fillStyle = grad; g.fillRect(0, 0, 1024, 1024);
    // 트래버틴 무늬 (은은한 결)
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    g.lineWidth = 2.2;
    for (let i = 0; i < 46; i++) {
      const r = 150 + rnd() * 330;
      const a0 = rnd() * TAU, a1 = a0 + 0.5 + rnd() * 1.4;
      g.strokeStyle = rnd() < 0.5 ? 'rgba(150,118,76,0.07)' : 'rgba(255,247,228,0.10)';
      g.beginPath(); g.arc(512, 512, r, a0, a1); g.stroke();
    }
    // 동심 인레이 링
    g.strokeStyle = 'rgba(138,98,44,0.5)'; g.lineWidth = 6;
    g.beginPath(); g.arc(512, 512, 476, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(201,148,47,0.65)'; g.lineWidth = 3;
    g.beginPath(); g.arc(512, 512, 460, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(138,98,44,0.3)'; g.lineWidth = 2.5;
    g.beginPath(); g.arc(512, 512, 322, 0, TAU); g.stroke();
    // 작은 별 장식 점
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * TAU; const r = 440;
      g.fillStyle = 'rgba(201,148,47,0.75)';
      g.beginPath(); g.arc(512 + Math.cos(a) * r, 512 + Math.sin(a) * r, 3.2, 0, TAU); g.fill();
    }
    const topTex = new THREE.CanvasTexture(cvs);
    topTex.colorSpace = THREE.SRGBColorSpace;
    topTex.anisotropy = 4;
    const topMat = new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.62, metalness: 0.06 });
    const top = new THREE.Mesh(new THREE.CircleGeometry(TABLE_R, 72), topMat);
    top.rotation.x = -Math.PI / 2;
    top.position.y = TABLE_TOP;
    top.receiveShadow = true;
    this.scene.add(top);

    // 금속 테두리
    const rim = new THREE.Mesh(new THREE.TorusGeometry(TABLE_R + 0.02, 0.085, 10, 72), this.M.bronze);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = TABLE_TOP - 0.02;
    rim.castShadow = true;
    this.scene.add(rim);

    // 테이블 다리 받침
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.2, 0.7, 40), sideMat);
    foot.position.y = 0.35;
    foot.castShadow = true;
    this.scene.add(foot);

    // 중앙 엠블럼 원판 (시대 텍스처는 setAge 에서 갱신)
    this.emblemCanvas = document.createElement('canvas');
    this.emblemCanvas.width = 512; this.emblemCanvas.height = 512;
    this.emblemTex = new THREE.CanvasTexture(this.emblemCanvas);
    this.emblemTex.colorSpace = THREE.SRGBColorSpace;
    this.emblemTex.anisotropy = 4;
    const embMat = new THREE.MeshStandardMaterial({ map: this.emblemTex, roughness: 0.55, metalness: 0.25, emissive: 0x1a1408, emissiveIntensity: 0.4 });
    this.emblemDisc = new THREE.Mesh(new THREE.CircleGeometry(1.42, 48), embMat);
    this.emblemDisc.rotation.x = -Math.PI / 2;
    this.emblemDisc.position.y = TABLE_TOP + 0.012;
    this.scene.add(this.emblemDisc);

    // 손패 넘기기 방향 회전 링 (화살촉 12개)
    this.arrowGroup = new THREE.Group();
    this.arrowGroup.position.y = TABLE_TOP + 0.045;
    const arrowGeo = new THREE.ConeGeometry(0.105, 0.30, 5);
    arrowGeo.rotateX(Math.PI / 2);    // 화살촉이 +Z(접선 방향)를 향하도록 눕힘
    arrowGeo.translate(0, 0, 0.12);
    const arrowMat = new THREE.MeshStandardMaterial({ color: 0xffe2a0, emissive: 0xffb347, emissiveIntensity: 1.5, roughness: 0.35, metalness: 0.3 });
    const ARROWS = 12;
    for (let i = 0; i < ARROWS; i++) {
      const a = (i / ARROWS) * TAU;
      const m = new THREE.Mesh(arrowGeo, arrowMat);
      m.position.set(Math.sin(a) * 1.9, 0, Math.cos(a) * 1.9);
      m.rotation.y = a + Math.PI / 2; // 접선 방향
      this.arrowGroup.add(m);
    }
    const ringGeo = new THREE.TorusGeometry(1.9, 0.018, 6, 64);
    ringGeo.rotateX(Math.PI / 2);
    const ring = new THREE.Mesh(ringGeo, arrowMat);
    this.arrowGroup.add(ring);
    this.arrowGroup.userData.arrowMat = arrowMat;
    this.scene.add(this.arrowGroup);

    this._drawEmblem(1, 'left');
  }

  _drawEmblem(age, dir) {
    const g = this.emblemCanvas.getContext('2d');
    const W = 512;
    g.clearRect(0, 0, W, W);
    // 배경 원
    const grad = g.createRadialGradient(256, 210, 30, 256, 256, 256);
    grad.addColorStop(0, '#26386e');
    grad.addColorStop(0.7, '#16224e');
    grad.addColorStop(1, '#0c1330');
    g.beginPath(); g.arc(256, 256, 252, 0, TAU); g.fillStyle = grad; g.fill();
    // 금테
    g.lineWidth = 14; g.strokeStyle = '#e5b84f';
    g.beginPath(); g.arc(256, 256, 240, 0, TAU); g.stroke();
    g.lineWidth = 3; g.strokeStyle = 'rgba(229,184,79,0.65)';
    g.beginPath(); g.arc(256, 256, 214, 0, TAU); g.stroke();
    // 장식 점
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU;
      g.fillStyle = i % 2 ? '#e5b84f' : '#9db4e8';
      g.beginPath(); g.arc(256 + Math.cos(a) * 226, 256 + Math.sin(a) * 226, i % 2 ? 5 : 3.4, 0, TAU); g.fill();
    }
    // 텍스트
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#f0d28a';
    g.font = '700 46px ' + FONT_KR;
    g.fillText('시대', 256, 142);
    g.fillStyle = '#ffe7a6';
    g.font = '700 190px ' + FONT_SERIF;
    g.fillText(ROMAN[age] || 'I', 256, 288);
    g.fillStyle = '#d6c090';
    g.font = '700 30px ' + FONT_KR;
    g.fillText(dir === 'left' ? '← 왼쪽으로 넘기기' : '오른쪽으로 넘기기 →', 256, 438);
    this.emblemTex.needsUpdate = true;
  }

  /* =====================================================================
     불가사의 3D 미니어처 빌더 (로우폴리)
     각 빌더는 단계별 Group 배열(길이 = stages 수)을 반환한다.
     ===================================================================== */
  _box(w, h, d, mat, x, y, z) {
    const THREE = this.THREE;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }
  _cyl(rt, rb, h, seg, mat, x, y, z) {
    const THREE = this.THREE;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }
  _cone(r, h, seg, mat, x, y, z) {
    const THREE = this.THREE;
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = true;
    return m;
  }
  _sph(r, mat, x, y, z, seg) {
    const THREE = this.THREE;
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg || 8, seg ? Math.max(4, seg - 2) : 6), mat);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = true;
    return m;
  }
  _pyr4(rb, rt, h, mat, x, yBase, z) { // 4각뿔대(정렬)
    const m = this._cyl(rt, rb, h, 4, mat, x || 0, yBase + h / 2, z || 0);
    m.rotation.y = Math.PI / 4;
    return m;
  }
  _prism(w, h, d, mat, yBase) { // 삼각 박공 지붕
    const THREE = this.THREE;
    const shape = new THREE.Shape();
    shape.moveTo(-w / 2, 0); shape.lineTo(w / 2, 0); shape.lineTo(0, h); shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
    geo.translate(0, 0, -d / 2);
    const m = new THREE.Mesh(geo, mat);
    m.position.y = yBase;
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }
  _col(h, r, mat, x, yBase, z) {
    const THREE = this.THREE;
    const g = new THREE.Group();
    g.add(this._cyl(r * 0.84, r, h, 8, mat, 0, yBase + h / 2, 0));
    g.add(this._box(r * 2.5, r * 0.7, r * 2.5, mat, 0, yBase + h + r * 0.3, 0));
    g.position.set(x, 0, z);
    return g;
  }
  _grp(list) {
    const THREE = this.THREE;
    const g = new THREE.Group();
    list.forEach((m) => g.add(m));
    return g;
  }

  _buildWonder(id, nStages) {
    const THREE = this.THREE;
    const M = this.M;
    const B = (parts) => parts;
    switch (id) {
      case 'gizah': {
        const parts = [];
        if (nStages >= 4) {
          parts.push(this._grp([this._pyr4(1.0, 0.76, 0.36, M.stone, 0, 0), this._box(1.06, 0.05, 1.06, M.stoneDark, 0, 0.03, 0)]));
          parts.push(this._grp([this._pyr4(0.76, 0.54, 0.32, M.stoneLight, 0, 0.36)]));
          parts.push(this._grp([this._pyr4(0.54, 0.32, 0.30, M.stone, 0, 0.68)]));
          parts.push(this._grp([this._pyr4(0.32, 0.0, 0.32, M.gold, 0, 0.98), this._sph(0.05, M.gold, 0, 1.33, 0)]));
        } else {
          parts.push(this._grp([this._pyr4(1.0, 0.8, 0.27, M.stone, 0, 0), this._pyr4(0.8, 0.62, 0.22, M.stoneLight, 0, 0.27), this._box(1.06, 0.05, 1.06, M.stoneDark, 0, 0.03, 0)]));
          parts.push(this._grp([this._pyr4(0.62, 0.36, 0.38, M.stoneLight, 0, 0.49)]));
          parts.push(this._grp([this._pyr4(0.36, 0.0, 0.36, M.gold, 0, 0.87), this._sph(0.05, M.gold, 0, 1.26, 0)]));
        }
        return parts;
      }
      case 'alexandria': {
        const p0 = this._grp([
          this._box(0.68, 0.62, 0.68, M.stone, 0, 0.31, 0),
          this._box(0.78, 0.08, 0.78, M.stoneLight, 0, 0.66, 0),
          this._box(0.1, 0.64, 0.1, M.stoneLight, -0.31, 0.32, 0.31),
          this._box(0.1, 0.64, 0.1, M.stoneLight, 0.31, 0.32, 0.31),
          this._box(0.1, 0.64, 0.1, M.stoneLight, -0.31, 0.32, -0.31),
          this._box(0.1, 0.64, 0.1, M.stoneLight, 0.31, 0.32, -0.31),
          this._box(0.18, 0.32, 0.05, M.dark, 0, 0.2, 0.35)
        ]);
        const p1 = this._grp([
          this._cyl(0.24, 0.31, 0.58, 8, M.stoneLight, 0, 0.99, 0),
          this._cyl(0.33, 0.33, 0.05, 12, M.stone, 0, 0.73, 0)
        ]);
        const beamGrp = new THREE.Group();
        const beamGeo = new THREE.ConeGeometry(0.34, 3.2, 12, 1, true);
        beamGeo.translate(0, -1.6, 0);
        const beam = new THREE.Mesh(beamGeo, M.beamWarm);
        beamGrp.add(beam);
        beamGrp.position.set(0, 1.76, 0);
        beamGrp.rotation.z = Math.PI / 2;
        this.spinners.push({ obj: beamGrp, speed: 1.35 });
        const flame = this._sph(0.09, M.fire, 0, 1.78, 0, 6);
        this.flickers.push({ mesh: flame, base: 1, phase: Math.random() * 6 });
        const p2 = this._grp([
          this._cyl(0.16, 0.19, 0.30, 8, M.marble, 0, 1.43, 0),
          this._cone(0.21, 0.16, 8, M.gold, 0, 1.65, 0),
          flame
        ]);
        p2.add(beamGrp);
        return B([p0, p1, p2]);
      }
      case 'babylon': {
        const bushes = [];
        const rr = [[-0.36, 0.5, -0.36], [0.36, 0.5, -0.36], [-0.36, 0.5, 0.36], [0.36, 0.5, 0.36], [0, 0.52, 0.42]];
        rr.forEach(([x, y, z]) => bushes.push(this._sph(0.1, M.greenDark, x, y, z, 6)));
        const p0 = this._grp([
          this._box(0.96, 0.42, 0.96, M.brick, 0, 0.21, 0),
          this._box(1.0, 0.06, 1.0, M.stoneLight, 0, 0.43, 0)
        ].concat(bushes));
        const p1 = this._grp([
          this._box(0.7, 0.36, 0.7, M.brickDark, 0, 0.64, 0),
          this._box(0.74, 0.05, 0.74, M.stoneLight, 0, 0.84, 0),
          this._sph(0.11, M.green, -0.26, 0.9, 0.26, 6),
          this._sph(0.1, M.green, 0.26, 0.9, 0.24, 6),
          this._sph(0.1, M.green, -0.24, 0.9, -0.26, 6),
          this._sph(0.1, M.greenDark, 0.25, 0.9, -0.25, 6),
          this._box(0.05, 0.34, 0.02, M.green, -0.2, 0.62, 0.36),
          this._box(0.05, 0.30, 0.02, M.green, 0.22, 0.64, 0.36)
        ]);
        const p2 = this._grp([
          this._box(0.46, 0.32, 0.46, M.brick, 0, 1.02, 0),
          this._box(0.5, 0.05, 0.5, M.stoneLight, 0, 1.2, 0),
          this._cone(0.1, 0.38, 6, M.green, -0.1, 1.42, -0.06),
          this._cone(0.085, 0.3, 6, M.greenDark, 0.11, 1.38, 0.05),
          this._cone(0.07, 0.22, 6, M.green, 0.2, 1.33, -0.12),
          this._box(0.3, 0.02, 0.3, M.water, 0, 1.235, 0),
          this._box(0.08, 0.55, 0.025, M.water, 0, 0.94, 0.27),
          this._box(0.025, 0.45, 0.08, M.water, 0.27, 0.99, 0)
        ]);
        return B([p0, p1, p2]);
      }
      case 'rhodos': {
        const p0 = this._grp([
          this._box(0.36, 0.28, 0.54, M.stone, -0.27, 0.14, 0),
          this._box(0.36, 0.28, 0.54, M.stone, 0.27, 0.14, 0),
          this._box(0.9, 0.13, 0.56, M.stoneLight, 0, 0.345, 0),
          this._box(1.0, 0.06, 0.64, M.stoneDark, 0, 0.02, 0)
        ]);
        const p1 = this._grp([
          this._cyl(0.085, 0.1, 0.56, 8, M.bronze, -0.2, 0.69, 0),
          this._cyl(0.085, 0.1, 0.56, 8, M.bronze, 0.2, 0.69, 0),
          this._cyl(0.185, 0.27, 0.36, 8, M.bronze, 0, 1.15, 0),
          this._cyl(0.275, 0.28, 0.05, 10, M.bronzeHi, 0, 0.985, 0)
        ]);
        const armR = this._cyl(0.045, 0.05, 0.42, 6, M.bronze, 0.3, 1.66, 0);
        armR.rotation.z = -0.55;
        const flame = this._sph(0.095, M.fire, 0.42, 2.0, 0, 6);
        this.flickers.push({ mesh: flame, base: 1, phase: Math.random() * 6 });
        const armL = this._cyl(0.045, 0.05, 0.36, 6, M.bronze, -0.29, 1.52, 0);
        armL.rotation.z = 0.32;
        const p2 = this._grp([
          this._cyl(0.155, 0.19, 0.36, 8, M.bronze, 0, 1.5, 0),
          this._box(0.52, 0.11, 0.2, M.bronze, 0, 1.68, 0),
          this._sph(0.115, M.bronzeHi, 0, 1.82, 0, 8),
          this._cone(0.14, 0.16, 6, M.gold, 0, 1.95, 0),
          armR,
          this._cyl(0.055, 0.07, 0.12, 6, M.gold, 0.42, 1.88, 0),
          flame,
          armL,
          this._box(0.16, 0.44, 0.07, M.bronzeDark, -0.28, 1.42, 0.05)
        ]);
        return B([p0, p1, p2]);
      }
      case 'ephesos': {
        const p0 = this._grp([
          this._box(1.04, 0.07, 0.68, M.stoneLight, 0, 0.035, 0),
          this._box(0.96, 0.07, 0.60, M.marble, 0, 0.105, 0),
          this._box(0.88, 0.07, 0.52, M.marbleLight, 0, 0.175, 0)
        ]);
        for (let i = 0; i < 6; i++) {
          const x = -0.34 + i * 0.136;
          p0.add(this._col(0.48, 0.042, M.marble, x, 0.21, 0.19));
          p0.add(this._col(0.48, 0.042, M.marble, x, 0.21, -0.19));
        }
        const p1 = this._grp([
          this._box(0.88, 0.11, 0.54, M.marbleLight, 0, 0.775, 0),
          this._box(0.92, 0.035, 0.58, M.gold, 0, 0.795, 0),
          this._box(0.44, 0.38, 0.26, M.stoneLight, 0, 0.46, 0),
          this._col(0.46, 0.04, M.marble, -0.17, 0.21, 0.02),
          this._col(0.46, 0.04, M.marble, 0.17, 0.21, 0.02)
        ]);
        const pedimentSun = this._cyl(0.07, 0.07, 0.02, 12, M.gold, 0, 0.93, 0.288);
        pedimentSun.rotation.x = Math.PI / 2;
        const p2 = this._grp([
          this._prism(0.92, 0.27, 0.56, M.marbleLight, 0.83),
          this._sph(0.055, M.gold, 0, 1.135, 0),
          this._sph(0.04, M.gold, -0.42, 1.0, 0.29),
          this._sph(0.04, M.gold, 0.42, 1.0, 0.29),
          pedimentSun
        ]);
        return B([p0, p1, p2]);
      }
      case 'halikarnassos': {
        const p0 = this._grp([
          this._box(0.98, 0.62, 0.82, M.marble, 0, 0.31, 0),
          this._box(0.94, 0.06, 0.78, M.stoneDark, 0, 0.2, 0),
          this._box(1.02, 0.05, 0.86, M.gold, 0, 0.6, 0),
          this._box(1.04, 0.07, 0.88, M.stoneLight, 0, 0.04, 0)
        ]);
        const p1 = this._grp([
          this._box(0.82, 0.09, 0.66, M.marbleLight, 0, 1.095, 0),
          this._box(0.86, 0.03, 0.70, M.gold, 0, 1.12, 0)
        ]);
        for (let i = 0; i < 5; i++) {
          const x = -0.3 + i * 0.15;
          p1.add(this._col(0.42, 0.038, M.marbleLight, x, 0.625, 0.27));
          p1.add(this._col(0.42, 0.038, M.marbleLight, x, 0.625, -0.27));
        }
        [-0.14, 0.0, 0.14].forEach((z) => {
          p1.add(this._col(0.42, 0.038, M.marbleLight, 0.36, 0.625, z));
          p1.add(this._col(0.42, 0.038, M.marbleLight, -0.36, 0.625, z));
        });
        p1.add(this._box(0.05, 0.22, 0.05, M.gold, -0.44, 0.73, -0.36));
        p1.add(this._box(0.05, 0.22, 0.05, M.gold, 0.44, 0.73, -0.36));
        const p2 = this._grp([
          this._box(0.72, 0.065, 0.56, M.marble, 0, 1.17, 0),
          this._box(0.56, 0.065, 0.44, M.marble, 0, 1.235, 0),
          this._box(0.40, 0.065, 0.32, M.marbleLight, 0, 1.30, 0),
          this._box(0.17, 0.09, 0.11, M.gold, 0, 1.38, 0),
          this._box(0.05, 0.07, 0.11, M.gold, -0.075, 1.4, 0.05),
          this._box(0.04, 0.07, 0.11, M.gold, -0.025, 1.4, 0.0),
          this._box(0.04, 0.07, 0.11, M.gold, 0.025, 1.4, 0.0),
          this._box(0.05, 0.07, 0.11, M.gold, 0.075, 1.4, 0.05),
          this._sph(0.045, M.gold, 0, 1.47, -0.02)
        ]);
        return B([p0, p1, p2]);
      }
      case 'olympia': {
        const p0 = this._grp([
          this._box(1.02, 0.07, 0.68, M.stoneLight, 0, 0.035, 0),
          this._box(0.94, 0.07, 0.60, M.marble, 0, 0.105, 0),
          this._box(0.86, 0.07, 0.52, M.marbleLight, 0, 0.175, 0)
        ]);
        for (let i = 0; i < 6; i++) {
          const x = -0.33 + i * 0.132;
          p0.add(this._col(0.46, 0.042, M.marbleLight, x, 0.21, 0.185));
          p0.add(this._col(0.46, 0.042, M.marbleLight, x, 0.21, -0.185));
        }
        const scepter = this._cyl(0.016, 0.016, 0.66, 6, M.gold, 0.2, 0.83, 0.02);
        const p1 = this._grp([
          this._box(0.38, 0.16, 0.32, M.marble, 0, 0.29, 0),
          this._box(0.24, 0.34, 0.07, M.gold, 0, 0.72, -0.11),
          this._cyl(0.12, 0.17, 0.30, 8, M.gold, 0, 0.65, 0),
          this._box(0.22, 0.18, 0.16, M.gold, 0, 0.87, 0),
          this._sph(0.085, M.gold, 0, 1.02, 0, 8),
          this._cone(0.1, 0.1, 6, M.gold, 0, 1.13, 0),
          scepter,
          this._sph(0.035, M.bronzeHi, 0.2, 1.19, 0.02, 6)
        ]);
        const p2 = this._grp([
          this._box(0.88, 0.1, 0.54, M.marbleLight, 0, 0.72, 0),
          this._box(0.92, 0.03, 0.58, M.gold, 0, 0.785, 0),
          this._prism(0.9, 0.26, 0.54, M.marbleLight, 0.80),
          this._sph(0.05, M.gold, 0, 1.095, 0)
        ]);
        return B([p0, p1, p2]);
      }
      default:
        return B([this._grp([this._box(0.6, 0.4, 0.6, M.stone, 0, 0.2, 0)])]);
    }
  }

  /* =====================================================================
     상태 → 씬 구성
     ===================================================================== */
  reset(state) {
    if (!this.ready) return;
    this.state = state;
    this._clearSeats();
    const THREE = this.THREE;
    const n = state.players.length;
    this.seats = [];
    for (let i = 0; i < n; i++) {
      const p = state.players[i];
      const w = AW.WONDER_BY_ID[p.wonderId];
      const side = w.sides[p.wonderSide];
      const theta = -i * TAU / n;
      const pos = polar(theta, SEAT_R);
      const accent = ACCENTS[i % ACCENTS.length];
      const seat = { pi: i, theta: theta, pos: new THREE.Vector3(pos.x, 0, pos.z), accent: accent, wonderId: p.wonderId, side: p.wonderSide, parts: [], tiles: {}, tray: null, group: null, hit: null, nameSprite: null };

      const grp = new THREE.Group();
      grp.position.copy(seat.pos);
      // 받침대
      const dais = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.16, 0.32, 28), this.M.dais);
      dais.position.y = 0.16; dais.castShadow = true; dais.receiveShadow = true;
      grp.add(dais);
      const trimMat = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.35, metalness: 0.55, emissive: accent, emissiveIntensity: 0.35 });
      const trim = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.035, 8, 36), trimMat);
      trim.rotation.x = Math.PI / 2; trim.position.y = 0.325;
      grp.add(trim);
      // 불가사의 기단
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.68, 0.1, 20), this.M.stoneDark);
      plinth.position.y = 0.37; plinth.castShadow = true; plinth.receiveShadow = true;
      grp.add(plinth);

      // 불가사의 단계 파트
      const wonderGroup = new THREE.Group();
      wonderGroup.position.y = 0.42;
      wonderGroup.scale.setScalar(1.25);
      const parts = this._buildWonder(p.wonderId, side.stages.length);
      parts.forEach((pg, idx) => {
        pg.visible = idx < p.stagesBuilt;
        if (pg.visible) pg.userData.shown = true;
        wonderGroup.add(pg);
        seat.parts.push(pg);
      });
      grp.add(wonderGroup);
      seat.wonderGroup = wonderGroup;

      // 이름표 스프라이트 (내 좌석은 금빛 펄스 링으로 표시하고 이름표는 숨김)
      const sprite = this._makeNameSprite(p.name, accent);
      sprite.position.set(0, 3.35, 0);
      sprite.visible = i !== state.humanIdx;
      grp.add(sprite);
      seat.nameSprite = sprite;

      // 내 도시 하이라이트 링
      if (i === state.humanIdx) {
        const ringMat = new THREE.MeshBasicMaterial({ color: 0xffd873, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false });
        const ring = new THREE.Mesh(new THREE.RingGeometry(1.28, 1.42, 40), ringMat);
        ring.rotation.x = -Math.PI / 2; ring.position.y = 0.36;
        grp.add(ring);
        seat.humanRing = ring;
      }

      // 클릭 히트박스 (투명)
      const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
      const hit = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 3.4, 12), hitMat);
      hit.position.y = 1.4;
      hit.userData.seatPi = i;
      grp.add(hit);
      seat.hit = hit;
      seat.group = grp;
      this.root.add(grp);

      // 테이블 위 도시 타일 트레이 (색깔별 스택)
      const trayPos = polar(theta, TILE_R);
      const trayMat = new THREE.MeshStandardMaterial({ map: this.trayTex, roughness: 0.78, metalness: 0.05 });
      const tray = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.035, 0.46), trayMat);
      tray.position.set(trayPos.x, TABLE_TOP + 0.035, trayPos.z);
      tray.rotation.y = theta;
      tray.receiveShadow = true;
      tray.userData.seatPi = i;
      this.root.add(tray);
      seat.tray = tray;
      seat.trayPos = new THREE.Vector3(trayPos.x, TABLE_TOP + 0.035, trayPos.z);

      TILE_ORDER.forEach((c) => { seat.tiles[c] = []; });
      const counts = this._colorCounts(p.cards);
      TILE_ORDER.forEach((c, k) => {
        for (let q = 0; q < counts[c]; q++) this._addTile(seat, c, k, false, 0);
      });

      this.seats.push(seat);
    }
    this.setAge(state.age, state.age === 2 ? 'right' : 'left', true);
    this.setPreset('overview', true);
  }

  _colorCounts(cards) {
    const counts = {};
    TILE_ORDER.forEach((c) => { counts[c] = 0; });
    cards.forEach((id) => {
      const c = AW.CARD_BY_ID[id];
      if (c && counts[c.color] !== undefined) counts[c.color]++;
    });
    return counts;
  }

  _tilePos(seat, k, q) {
    const THREE = this.THREE;
    // 트레이 로컬 좌표 (x: 색 슬롯, z: 0) → 월드 (트레이 회전 theta)
    const lx = (k - 3) * 0.225;
    const theta = seat.theta;
    const wx = Math.sin(theta) * TILE_R + Math.cos(theta) * lx;
    const wz = Math.cos(theta) * TILE_R - Math.sin(theta) * lx;
    const wy = TABLE_TOP + 0.072 + 0.0375 + q * 0.078;
    return new THREE.Vector3(wx, wy, wz);
  }

  _addTile(seat, color, k, pop, delay) {
    const THREE = this.THREE;
    const arr = seat.tiles[color];
    const q = arr.length;
    const mesh = new THREE.Mesh(this.tileGeo, this.tileMats[color]);
    const pos = this._tilePos(seat, k, q);
    mesh.position.copy(pos);
    mesh.rotation.y = seat.theta;
    mesh.castShadow = true;
    this.root.add(mesh);
    arr.push(mesh);
    if (pop) {
      mesh.scale.setScalar(0.01);
      this.anims.push({ type: 'pop', obj: mesh, t: -(delay || 0), dur: 0.38, from: 0.01, to: 1, rise: 0.22 });
      this.counters.tilesPopped++;
    }
  }

  _makeNameSprite(name, accent) {
    const THREE = this.THREE;
    const cvs = document.createElement('canvas');
    cvs.width = 512; cvs.height = 128;
    const g = cvs.getContext('2d');
    const col = '#' + accent.toString(16).padStart(6, '0');
    g.clearRect(0, 0, 512, 128);
    // 둥근 배경
    const r = 44;
    g.beginPath();
    g.moveTo(16 + r, 14); g.lineTo(496 - r, 14); g.quadraticCurveTo(496, 14, 496, 14 + r);
    g.lineTo(496, 114 - r); g.quadraticCurveTo(496, 114, 496 - r, 114);
    g.lineTo(16 + r, 114); g.quadraticCurveTo(16, 114, 16, 114 - r);
    g.lineTo(16, 14 + r); g.quadraticCurveTo(16, 14, 16 + r, 14);
    g.closePath();
    g.fillStyle = 'rgba(10, 12, 28, 0.66)'; g.fill();
    g.lineWidth = 6; g.strokeStyle = col; g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#fff3d8';
    g.font = '800 58px ' + FONT_KR;
    g.fillText(String(name), 256, 67);
    const tex = new THREE.CanvasTexture(cvs);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(1.6, 0.4, 1);
    return sp;
  }

  _clearSeats() {
    const THREE = this.THREE;
    if (this.root) {
      while (this.root.children.length) {
        const c = this.root.children.pop();
        c.traverse((o) => {
          if (o.geometry && o.geometry !== this.tileGeo && !o.isSprite) {
            try { o.geometry.dispose(); } catch (e) { /* shared */ }
          }
          if (o.isSprite && o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
        });
      }
    }
    this.seats = [];
    this.anims = [];
    this.sparks.forEach((s) => this._disposeSpark(s));
    this.sparks = [];
    this.flickers = [];
    this.spinners = [];
  }

  /* =====================================================================
     턴 결과 → 3D 연출
     ===================================================================== */
  applyTurnDiff(before, after) {
    if (!this.ready || !before || !after) return;
    const E = AW.engine;
    this.counters.turns++;
    const n = after.players.length;
    // 1) 새 카드 타일 + 불가사의 단계 솟아오름
    for (let pi = 0; pi < n; pi++) {
      const seat = this.seats[pi];
      if (!seat) continue;
      const bp = before.players[pi], ap = after.players[pi];
      const newCards = ap.cards.slice(bp.cards.length);
      newCards.forEach((id, idx) => {
        const c = AW.CARD_BY_ID[id];
        const k = TILE_ORDER.indexOf(c.color);
        this._addTile(seat, c.color, k, true, 0.10 + idx * 0.10);
      });
      const gained = ap.stagesBuilt - bp.stagesBuilt;
      for (let q = 0; q < gained; q++) {
        const idx = bp.stagesBuilt + q;
        const pg = seat.parts[idx];
        if (!pg) continue;
        pg.visible = true;
        const delay = 0.12 + q * 0.12;
        // 솟아오름: 전체 파트 스케일 팝 + 살짝 아래에서 올라옴
        this.anims.push({ type: 'pop', obj: pg, t: -delay, dur: 0.62, from: 0.02, to: 1, rise: 0.45, y0: pg.position.y });
        this._schedule(delay + 0.05, () => this._spawnSparks(seat.pos.x, 0.9, seat.pos.z, 0xffd873, 46, 1.9));
        this.counters.stagesPopped++;
      }
    }
    // 2) 이웃 교역 코인 비행
    const recs = (after.lastTurn && after.lastTurn.summary) || [];
    const transfers = [];
    recs.forEach((rec) => {
      if (!rec.cost) return;
      let tr = null;
      try {
        if (rec.type === 'build') {
          const chk = E.canBuild(before, rec.pi, rec.cardId);
          if (chk.ok && chk.trade) tr = chk.trade;
        } else if (rec.type === 'wonder') {
          const chk = E.canWonder(before, rec.pi);
          if (chk.ok && chk.trade) tr = chk.trade;
        }
      } catch (e) { /* ignore */ }
      if (tr && tr.ok) {
        if (tr.leftCoins) transfers.push({ from: rec.pi, to: E.leftOf(after, rec.pi), n: tr.leftCoins });
        if (tr.rightCoins) transfers.push({ from: rec.pi, to: E.rightOf(after, rec.pi), n: tr.rightCoins });
      } else if (tr === null) {
        const dp = after.players[rec.pi].coins - before.players[rec.pi].coins;
        if (dp < 0) {
          [[E.leftOf(after, rec.pi)], [E.rightOf(after, rec.pi)]].forEach(([nb]) => {
            const dg = after.players[nb].coins - before.players[nb].coins;
            if (dg > 0) transfers.push({ from: rec.pi, to: nb, n: Math.min(dg, 5) });
          });
        }
      }
    });
    transfers.forEach((t, i) => this._flyCoins(t.from, t.to, t.n, 0.18 + i * 0.08));

    // 3) 효과로 얻은 코인 반짝임
    recs.forEach((rec) => {
      if (rec.gained > 0 && rec.type !== 'discard') {
        const seat = this.seats[rec.pi];
        if (seat) {
          this._schedule(0.25, () => this._spawnSparks(seat.pos.x, 1.6, seat.pos.z, 0xffe08a, 18, 1.1));
        }
      }
    });
  }

  _schedule(delay, fn) {
    this.anims.push({ type: 'call', t: -delay, dur: 0.001, fn: fn });
  }

  _flyCoins(fromPi, toPi, amount, delay) {
    const THREE = this.THREE;
    const from = this.seats[fromPi], to = this.seats[toPi];
    if (!from || !to) return;
    const cnt = clamp(Math.round(amount), 1, 6);
    this.counters.coinFlights += cnt;
    const coinGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.04, 16);
    const coinMat = new THREE.MeshStandardMaterial({ color: 0xf3c64e, metalness: 0.9, roughness: 0.22, emissive: 0x7a5200, emissiveIntensity: 0.7 });
    for (let i = 0; i < cnt; i++) {
      const holder = new THREE.Group();
      const disc = new THREE.Mesh(coinGeo, coinMat);
      disc.rotation.x = Math.PI / 2;
      holder.add(disc);
      holder.position.set(from.pos.x, 1.75, from.pos.z);
      this.root.add(holder);
      const p0 = new THREE.Vector3(from.pos.x, 1.75, from.pos.z);
      const p2 = new THREE.Vector3(to.pos.x, 1.85, to.pos.z);
      const mid = p0.clone().add(p2).multiplyScalar(0.5);
      mid.y += 1.8 + Math.random() * 0.7;
      const jitter = new THREE.Vector3((Math.random() - 0.5) * 0.5, Math.random() * 0.3, (Math.random() - 0.5) * 0.5);
      this.anims.push({
        type: 'coin', obj: holder, disc: disc, t: -(delay + i * 0.07), dur: 0.62,
        p0: p0, p1: mid.add(jitter), p2: p2, jitter: jitter, spin: 9 + Math.random() * 5
      });
    }
  }

  _spawnSparks(x, y, z, color, count, power) {
    const THREE = this.THREE;
    const N = count || 36;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(N * 3);
    const vel = [];
    for (let i = 0; i < N; i++) {
      pos[i * 3] = x + (Math.random() - 0.5) * 0.3;
      pos[i * 3 + 1] = y + Math.random() * 0.5;
      pos[i * 3 + 2] = z + (Math.random() - 0.5) * 0.3;
      const a = Math.random() * TAU, u = Math.random();
      const sp = (0.7 + Math.random() * 1.5) * (power || 1.4);
      vel.push(new THREE.Vector3(Math.cos(a) * sp * (0.4 + u * 0.5), (1.3 + Math.random() * 1.7) * (power || 1.4) * 0.7, Math.sin(a) * sp * (0.4 + u * 0.5)));
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: color || 0xffd873, size: 0.17, transparent: true, opacity: 1,
      blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true
    });
    const pts = new THREE.Points(geo, mat);
    this.root.add(pts);
    const sp = { pts: pts, geo: geo, mat: mat, vel: vel, t: 0, dur: 1.05 };
    this.sparks.push(sp);
  }

  _disposeSpark(s) {
    try {
      if (s.pts.parent) s.pts.parent.remove(s.pts);
      s.geo.dispose(); s.mat.dispose();
    } catch (e) { /* ignore */ }
  }

  /* ---------- 군사 충돌 이펙트 ---------- */
  playConflict(conflict) {
    if (!this.ready || !conflict) return;
    const THREE = this.THREE;
    const E = AW.engine;
    this.counters.conflicts++;
    const state = this.state;
    if (!state) return;
    const seen = {};
    conflict.results.forEach((row) => {
      row.vs.forEach((v) => {
        const a = Math.min(row.pi, v.opp), b = Math.max(row.pi, v.opp);
        const key = a + '-' + b;
        if (seen[key]) return;
        seen[key] = true;
        const sa = this.seats[row.pi], sb = this.seats[v.opp];
        if (!sa || !sb) return;
        const resA = row.pi === a ? v.res : (v.res === 'win' ? 'lose' : v.res === 'lose' ? 'win' : 'tie');
        this._clashPair(a, b, resA, 0);
      });
    });
  }

  _clashPair(a, b, resFromA, delay) {
    const THREE = this.THREE;
    const sa = this.seats[a], sb = this.seats[b];
    const pa = new THREE.Vector3(sa.pos.x, 1.45, sa.pos.z);
    const pb = new THREE.Vector3(sb.pos.x, 1.45, sb.pos.z);
    const mid = pa.clone().add(pb).multiplyScalar(0.5);
    mid.y = 1.7;
    const dir = pb.clone().sub(pa);
    const len = dir.length();
    dir.normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const beamGeo = new THREE.CylinderGeometry(0.05, 0.05, 1, 6, 1, true);
    const cols = resFromA === 'tie'
      ? [0xdfe6ff]
      : (resFromA === 'win' ? [0xffb23e, 0xd9483a] : [0xd9483a, 0xffb23e]);
    // 절반 빔 2개 (승자 쪽 / 패자 쪽)
    const halves = resFromA === 'tie'
      ? [{ from: pa, to: pb, color: 0xdfe6ff }]
      : [{ from: resFromA === 'win' ? pa : pb, to: mid, color: cols[0] }, { from: resFromA === 'win' ? pb : pa, to: mid, color: cols[1] }];
    halves.forEach((h, hi) => {
      const d = h.to.clone().sub(h.from);
      const L = d.length();
      const mat = new THREE.MeshBasicMaterial({ color: h.color, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
      const m = new THREE.Mesh(beamGeo, mat);
      m.position.copy(h.from).add(d.clone().multiplyScalar(0.5));
      m.quaternion.copy(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
      m.scale.set(1, L, 1);
      this.root.add(m);
      this.anims.push({ type: 'beam', obj: m, mat: mat, t: -(delay + 0.05 + hi * 0.03), dur: 1.7, baseScale: 1 });
    });
    // 충격파 링
    const ringGeo = new THREE.RingGeometry(0.3, 0.44, 28);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.copy(mid); ring.position.y = TABLE_TOP + 0.06;
    ring.rotation.x = -Math.PI / 2;
    this.root.add(ring);
    this.anims.push({ type: 'shock', obj: ring, mat: ringMat, t: -(delay + 0.12), dur: 1.1, from: 0.2, to: 3.2 });
    // 방패 배지 스프라이트
    const mark = resFromA === 'tie' ? '무' : resFromA === 'win' ? '승' : '패';
    const shieldCol = resFromA === 'tie' ? '#c9d2e6' : resFromA === 'win' ? '#f1c95c' : '#e0604e';
    const sp = this._makeShieldSprite(mark, shieldCol);
    sp.position.copy(mid); sp.position.y = 2.6;
    sp.scale.setScalar(0.01);
    this.root.add(sp);
    this.anims.push({ type: 'pop', obj: sp, t: -(delay + 0.18), dur: 1.35, from: 0.01, to: 1, rise: 0.2, sprite: true, hold: 0.7 });
  }

  _makeShieldSprite(ch, col) {
    const THREE = this.THREE;
    const cvs = document.createElement('canvas');
    cvs.width = 128; cvs.height = 128;
    const g = cvs.getContext('2d');
    g.clearRect(0, 0, 128, 128);
    g.beginPath();
    g.moveTo(64, 10); g.quadraticCurveTo(100, 22, 112, 26);
    g.quadraticCurveTo(112, 78, 64, 118);
    g.quadraticCurveTo(16, 78, 16, 26);
    g.quadraticCurveTo(28, 22, 64, 10);
    g.closePath();
    g.fillStyle = col; g.fill();
    g.lineWidth = 6; g.strokeStyle = '#fff6e0'; g.stroke();
    g.fillStyle = '#2a1a05'; g.font = '900 54px ' + FONT_KR;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(ch, 64, 64);
    const tex = new THREE.CanvasTexture(cvs);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
    const s = new THREE.Sprite(mat);
    return s;
  }

  /* ---------- 시대/방향 ---------- */
  setAge(age, dir, instant) {
    this.age = age;
    this.passDir = dir;
    this._drawEmblem(age, dir);
    this.arrowSpin = dir === 'left' ? -1 : 1;
    if (this.emblemDisc) {
      if (instant) this.emblemDisc.scale.setScalar(1);
      else this.anims.push({ type: 'scale', obj: this.emblemDisc, t: -0.05, dur: 0.55, from: 0.86, to: 1 });
    }
    this.counters.agesSet++;
  }

  /* ---------- 속도 ---------- */
  setSpeed(v) { this.speed = v === 2 ? 2 : 1; }

  /* =====================================================================
     카메라
     ===================================================================== */
  _isPortrait() { return this.canvas.clientWidth > 0 && this.canvas.clientHeight / this.canvas.clientWidth > 1.25; }

  presetView(name) {
    const seat0 = this.seats[0];
    const sx = seat0 ? seat0.pos.x : 0, sz = seat0 ? seat0.pos.z : SEAT_R;
    const mob = this._isPortrait();
    if (name === 'me') {
      return mob
        ? { tx: sx * 0.9, ty: 0.9, tz: sz * 0.84, theta: 0, phi: 1.02, radius: 9.9 }
        : { tx: sx * 0.9, ty: 0.8, tz: sz * 0.84, theta: 0, phi: 1.02, radius: 7.9 };
    }
    if (name === 'neighbors') {
      return mob
        ? { tx: 0, ty: 0.75, tz: 3.0, theta: 0, phi: 0.86, radius: 21.5 }
        : { tx: 0, ty: 0.72, tz: 2.4, theta: 0, phi: 1.05, radius: 14.0 };
    }
    return mob
      ? { tx: 0, ty: 0.5, tz: 1.3, theta: 0, phi: 0.78, radius: 27.2 }
      : { tx: 0, ty: 1.0, tz: 1.35, theta: 0, phi: 1.24, radius: 17.4 };
  }

  setPreset(name, instant) {
    this.camPreset = name;
    const to = this.presetView(name);
    if (instant) {
      this.cam = to;
      this.camTween = null;
    } else {
      this.camTween = { t: 0, dur: 0.7, from: Object.assign({}, this.cam), to: to };
    }
    if (this.hooks.onCameraChange) this.hooks.onCameraChange(name);
  }

  _applyCamera() {
    const c = this.cam;
    const sp = Math.sin(c.phi), cp = Math.cos(c.phi);
    this.camera.position.set(
      c.tx + c.radius * sp * Math.sin(c.theta),
      c.ty + c.radius * cp,
      c.tz + c.radius * sp * Math.cos(c.theta)
    );
    this.camera.lookAt(c.tx, c.ty, c.tz);
  }

  /* ---------- 입력(드래그 회전 · 휠/핀치 줌 · 좌석 클릭) ---------- */
  _bindEvents() {
    if (this._bound) return;
    this._bound = true;
    const cv = this.canvas;
    cv.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      try { cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      this._ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this._ptr.size === 1) {
        this._downInfo = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0, id: e.pointerId };
      } else {
        this._downInfo = null;
        const pts = Array.from(this._ptr.values());
        this._pinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
      }
      cv.classList.add('dragging');
    });
    cv.addEventListener('pointermove', (e) => {
      const prev = this._ptr.get(e.pointerId);
      if (!prev) return;
      const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
      prev.x = e.clientX; prev.y = e.clientY;
      if (this._downInfo) this._downInfo.moved += Math.abs(dx) + Math.abs(dy);
      if (this._ptr.size >= 2) {
        const pts = Array.from(this._ptr.values());
        const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
        if (this._pinchDist > 0) {
          const ratio = this._pinchDist / d;
          this._userCam();
          this.cam.radius = clamp(this.cam.radius * ratio, 5.5, 34);
        }
        this._pinchDist = d;
        return;
      }
      if (this._downInfo && this._downInfo.moved > 4) {
        this._userCam();
        this.cam.theta -= dx * 0.0062;
        this.cam.phi = clamp(this.cam.phi - dy * 0.005, 0.22, 1.36);
      }
    });
    const end = (e) => {
      const had = this._ptr.has(e.pointerId);
      this._ptr.delete(e.pointerId);
      cv.classList.remove('dragging');
      if (this._ptr.size === 0 && had && this._downInfo && e.pointerId === this._downInfo.id) {
        const di = this._downInfo;
        this._downInfo = null;
        if (di.moved < 8 && performance.now() - di.t < 550) {
          this._pickSeat(e.clientX, e.clientY);
        }
      } else if (this._ptr.size === 0) {
        this._downInfo = null;
      }
    };
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
    cv.addEventListener('wheel', (e) => {
      e.preventDefault();
      this._userCam();
      this.cam.radius = clamp(this.cam.radius * Math.exp(e.deltaY * 0.0011), 5.5, 34);
    }, { passive: false });
    window.addEventListener('resize', () => this._resize());
    window.addEventListener('orientationchange', () => setTimeout(() => this._resize(), 120));
  }

  _userCam() {
    this.camTween = null;
    if (this.camPreset !== 'free') {
      this.camPreset = 'free';
      if (this.hooks.onCameraChange) this.hooks.onCameraChange('free');
    }
  }

  _pickSeat(clientX, clientY) {
    if (!this.ready) return;
    const THREE = this.THREE;
    const rect = this.canvas.getBoundingClientRect();
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((clientY - rect.top) / rect.height) * 2 + 1;
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(nx, ny), this.camera);
    const targets = [];
    this.seats.forEach((s) => { if (s.hit) targets.push(s.hit); });
    const hits = ray.intersectObjects(targets, false);
    if (hits && hits.length) {
      const pi = hits[0].object.userData.seatPi;
      if (this.hooks.onSeatClick) this.hooks.onSeatClick(pi);
    }
  }

  _resize() {
    if (!this.ready && !this.renderer) return;
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = this._isPortrait() ? 56 : 44;
    this.camera.updateProjectionMatrix();
    if (this.camPreset !== 'free') {
      const to = this.presetView(this.camPreset);
      if (!this.camTween) this.cam = to;
    }
  }

  setActive(v) {
    this.active = !!v;
    if (this.active) {
      this._resize();
      if (this.camPreset !== 'free') this.cam = this.presetView(this.camPreset);
    }
  }

  /* ---------- 루프 ---------- */
  _startLoop() {
    const tick = (now) => {
      this._raf = requestAnimationFrame(tick);
      const dt = Math.min(0.1, Math.max(0, (now - this._last) / 1000));
      this._last = now;
      if (!this.active) return;
      this._step(dt);
      this.renderer.render(this.scene, this.camera);
    };
    this._last = performance.now();
    this._raf = requestAnimationFrame(tick);
  }

  _step(dt) {
    const THREE = this.THREE;
    this.now += dt;
    // 손패 넘기기 화살촉 회전
    if (this.arrowGroup) this.arrowGroup.rotation.y += this.arrowSpin * 0.5 * dt;
    // 등대 불빛 빔 회전
    for (let i = 0; i < this.spinners.length; i++) {
      this.spinners[i].obj.rotation.y += this.spinners[i].speed * dt;
    }
    // 불꽃 흔들림
    for (let i = 0; i < this.flickers.length; i++) {
      const f = this.flickers[i];
      const s = f.base * (1 + 0.14 * Math.sin(this.now * 9 + f.phase) + 0.06 * Math.sin(this.now * 23 + f.phase));
      f.mesh.scale.setScalar(s);
    }
    // 내 도시 링 펄스
    const hs = this.seats && this.seats.length ? this.seats[0] : null;
    if (hs && hs.humanRing) {
      hs.humanRing.material.opacity = 0.55 + 0.35 * Math.sin(this.now * 2.6);
      const s = 1 + 0.025 * Math.sin(this.now * 2.6);
      hs.humanRing.scale.set(s, s, 1);
    }
    // 카메라 트윈
    if (this.camTween) {
      const tw = this.camTween;
      tw.t += dt;
      const k = clamp(tw.t / tw.dur, 0, 1);
      const e = easeInOutCubic(k);
      this.cam.tx = lerp(tw.from.tx, tw.to.tx, e);
      this.cam.ty = lerp(tw.from.ty, tw.to.ty, e);
      this.cam.tz = lerp(tw.from.tz, tw.to.tz, e);
      this.cam.theta = lerp(tw.from.theta, tw.to.theta, e);
      this.cam.phi = lerp(tw.from.phi, tw.to.phi, e);
      this.cam.radius = lerp(tw.from.radius, tw.to.radius, e);
      if (k >= 1) this.camTween = null;
    }
    this._applyCamera();

    // 애니메이션 (팝·코인·빔·충격파·스케일·콜)
    const sp = this.speed;
    for (let i = this.anims.length - 1; i >= 0; i--) {
      const a = this.anims[i];
      a.t += dt * sp;
      if (a.t < 0) continue;
      const k = clamp(a.t / a.dur, 0, 1);
      let done = false;
      if (a.type === 'pop') {
        const e = easeOutBack(Math.min(1, k / 0.75));
        const sc = a.from + (a.to - a.from) * e;
        if (a.sprite) {
          a.obj.scale.setScalar(Math.max(0.01, sc));
          a.obj.position.y = (a.obj.userData.baseY !== undefined ? a.obj.userData.baseY : a.obj.position.y);
        } else {
          a.obj.scale.setScalar(Math.max(0.01, sc));
          if (a.rise) a.obj.position.y = (a.y0 !== undefined ? a.y0 : 0) - a.rise * (1 - easeOutCubic(Math.min(1, k / 0.7)));
        }
        if (a.hold && k > 1 - a.hold / a.dur) {
          const fadeK = (k - (1 - a.hold / a.dur)) / (a.hold / a.dur);
          const fade = Math.max(0, 1 - fadeK);
          a.obj.scale.setScalar(Math.max(0.01, a.to * fade));
        }
        if (k >= 1) { done = true; if (a.sprite) { if (a.obj.parent) a.obj.parent.remove(a.obj); } }
      } else if (a.type === 'scale') {
        const e = easeOutBack(k);
        a.obj.scale.setScalar(a.from + (a.to - a.from) * e);
        if (k >= 1) done = true;
      } else if (a.type === 'coin') {
        const t = k;
        const inv = 1 - t;
        const p = new THREE.Vector3(
          inv * inv * a.p0.x + 2 * inv * t * a.p1.x + t * t * a.p2.x,
          inv * inv * a.p0.y + 2 * inv * t * a.p1.y + t * t * a.p2.y,
          inv * inv * a.p0.z + 2 * inv * t * a.p1.z + t * t * a.p2.z
        );
        a.obj.position.copy(p);
        a.disc.rotation.y += a.spin * dt;
        const sc = t > 0.86 ? Math.max(0.01, (1 - t) / 0.14) : 1;
        a.obj.scale.setScalar(sc);
        if (k >= 1) {
          done = true;
          if (a.obj.parent) a.obj.parent.remove(a.obj);
          this._spawnSparks(a.p2.x, 1.7, a.p2.z, 0xffe08a, 10, 0.9);
        }
      } else if (a.type === 'beam') {
        const pulse = 0.45 + 0.55 * Math.abs(Math.sin(k * Math.PI * 5));
        const fade = k > 0.7 ? (1 - k) / 0.3 : 1;
        a.mat.opacity = Math.max(0, 0.82 * pulse * fade);
        if (k >= 1) { done = true; if (a.obj.parent) a.obj.parent.remove(a.obj); a.mat.dispose(); }
      } else if (a.type === 'shock') {
        const e = easeOutCubic(k);
        const s = a.from + (a.to - a.from) * e;
        a.obj.scale.set(s, s, 1);
        a.mat.opacity = Math.max(0, 0.95 * (1 - k));
        if (k >= 1) { done = true; if (a.obj.parent) a.obj.parent.remove(a.obj); a.mat.dispose(); a.obj.geometry.dispose(); }
      } else if (a.type === 'call') {
        if (a.t >= 0) { try { a.fn(); } catch (e) { /* ignore */ } done = true; }
      }
      if (done) this.anims.splice(i, 1);
    }

    // 스파크 파티클
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.t += dt;
      const k = s.t / s.dur;
      if (k >= 1) { this._disposeSpark(s); this.sparks.splice(i, 1); continue; }
      const pos = s.geo.attributes.position.array;
      for (let j = 0; j < s.vel.length; j++) {
        const v = s.vel[j];
        v.y -= 3.2 * dt;
        pos[j * 3] += v.x * dt;
        pos[j * 3 + 1] += v.y * dt;
        pos[j * 3 + 2] += v.z * dt;
      }
      s.geo.attributes.position.needsUpdate = true;
      s.mat.opacity = 1 - k;
      s.mat.size = 0.17 * (1 - 0.4 * k);
    }
  }

  /* ---------- 테스트/디버그 ---------- */
  getDebugInfo() {
    const info = {
      ready: this.ready, active: this.active, failed: this.failed,
      threeRev: this.THREE ? this.THREE.REVISION : null,
      age: this.age, passDir: this.passDir, arrowSpin: this.arrowSpin, speed: this.speed,
      preset: this.camPreset, camTweening: !!this.camTween,
      camera: { theta: +this.cam.theta.toFixed(3), phi: +this.cam.phi.toFixed(3), radius: +this.cam.radius.toFixed(2),
        x: +this.camera.position.x.toFixed(2), y: +this.camera.position.y.toFixed(2), z: +this.camera.position.z.toFixed(2) },
      seats: this.seats.map((s) => ({
        pi: s.pi, wonderId: s.wonderId, side: s.side,
        stagesTotal: s.parts.length,
        stagesVisible: s.parts.filter((p) => p.visible).length,
        tiles: TILE_ORDER.reduce((o, c) => { o[c] = s.tiles[c].length; return o; }, {}),
        tilesTotal: TILE_ORDER.reduce((n, c) => n + s.tiles[c].length, 0),
        visibleMeshes: (() => { let n = 0; s.group.traverseVisible((o) => { if (o.isMesh) n++; }); return n; })()
      })),
      anims: this.anims.length, sparks: this.sparks.length, spinners: this.spinners.length,
      counters: Object.assign({}, this.counters),
      renderCalls: this.renderer ? this.renderer.info.render.calls : 0,
      triangles: this.renderer ? this.renderer.info.render.triangles : 0,
      canvas: { w: this.canvas.clientWidth, h: this.canvas.clientHeight, dpr: this.renderer ? this.renderer.getPixelRatio() : 0 }
    };
    return info;
  }

  seatScreenPos(pi) {
    const seat = this.seats[pi];
    if (!seat || !this.ready) return null;
    const THREE = this.THREE;
    const v = new THREE.Vector3(seat.pos.x, 1.4, seat.pos.z).project(this.camera);
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: rect.left + (v.x * 0.5 + 0.5) * rect.width,
      y: rect.top + (-v.y * 0.5 + 0.5) * rect.height,
      inFront: v.z < 1
    };
  }
}
