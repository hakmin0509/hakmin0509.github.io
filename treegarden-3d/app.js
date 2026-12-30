/* 3D 정원·조경 스튜디오 (TreeGarden 3D) — app.js
   절차적 3D 나무·식물 생성기 + 정원 꾸미기 + GLB/PNG 내보내기. Three.js r160. */
(function () {
  'use strict';

  /* ────────── 작은 도우미 ────────── */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function mulberry32(a) {
    a = a >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function growth(age) {
    const t = clamp((age - 1) / 149, 0, 1);
    return 0.2 + 0.8 * Math.pow(t, 0.52);
  }

  /* ────────── DOM ────────── */
  const appEl = $('#app');
  const stage = $('#stage');
  const canvas = $('#gl');
  const loadingEl = $('#loading');
  const fallbackEl = $('#fallback');
  const toastEl = $('#toast');
  const hintEl = $('#hint');
  const panelEl = $('#panel');
  const sheetToggle = $('#sheetToggle');
  const statLine = $('#statLine');
  const snippet = {
    vAge: $('#vAge'), vHeight: $('#vHeight'), vDensity: $('#vDensity'), vLush: $('#vLush'), vWind: $('#vWind'),
    sAge: $('#sAge'), sHeight: $('#sHeight'), sDensity: $('#sDensity'), sLush: $('#sLush'), sWind: $('#sWind')
  };

  let toastTimer = 0;
  function toast(msg, ms) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, ms || 1900);
  }

  if (!window.THREE || !window.OrbitControls || !window.GLTFExporter) {
    loadingEl.classList.add('hidden');
    fallbackEl.hidden = false;
    $('.fallback-card h1').textContent = '3D 엔진을 불러오지 못했어요';
    $('.fallback-card p').textContent = '인터넷 연결을 확인한 뒤 새로고침해 주세요. 첫 방문 뒤에는 오프라인에서도 열립니다.';
    return;
  }

  const THREE = window.THREE;

  /* ────────── 종류·팔레트 정의 ────────── */
  const LEAF_PAL = {
    oak: {
      spring: [0x8fc95c, 0x7dbb4e, 0xa2d469], summer: [0x3c7f33, 0x4a9040, 0x337a2e, 0x559b43],
      autumn: [0xc8742b, 0xb65a25, 0xd8953a, 0xa64a22], sunset: [0x5c8238, 0x6c9142, 0x4f7a34]
    },
    pine: {
      spring: [0x3b7d4b, 0x2f6b45, 0x47885a], summer: [0x2c6b45, 0x377b50, 0x265f3d],
      autumn: [0x326b48, 0x3d7a4f, 0x2b6040], sunset: [0x2a5c40, 0x376a48, 0x244f37]
    },
    cherry: {
      spring: [0xffb7d5, 0xffc9e0, 0xff9ec7, 0xffdbe9], summer: [0x5c9a4a, 0x6aa955, 0x4d8a3e],
      autumn: [0xdba33c, 0xc98a2f, 0xe3b24a], sunset: [0xe18ab0, 0xd9799f, 0xf0a5c4]
    },
    maple: {
      spring: [0x9cc060, 0x8bb652, 0xa9cc6e], summer: [0x5a9c46, 0x4a8a3c, 0x67a952],
      autumn: [0xe0532f, 0xd14322, 0xe8782f, 0xc2361c], sunset: [0xc45b2c, 0xd66a30, 0xb34e26]
    },
    willow: {
      spring: [0xa8cf6a, 0xb7d97a, 0x98c35c], summer: [0x6fa64c, 0x7db357, 0x619a42],
      autumn: [0xd6bf4a, 0xc9ad3f, 0xe0cc62], sunset: [0x8aa04a, 0x97ad52, 0x7d9443]
    },
    palm: {
      spring: [0x3f8c4a, 0x4b9a55, 0x358044], summer: [0x3a8747, 0x469654, 0x2f7740],
      autumn: [0x3f8a48, 0x4b9552, 0x35783f], sunset: [0x357a45, 0x408650, 0x2d6a3c]
    },
    shrub: {
      spring: [0x86c158, 0x75b04a, 0x96cd66], summer: [0x4a8a3c, 0x3f7f34, 0x57964a],
      autumn: [0xc9762b, 0xb35a25, 0xd89a3a], sunset: [0x5e8238, 0x6f9142]
    },
    flower: {
      spring: [0xff8fb3, 0xffd166, 0xffffff, 0xc792ff, 0xff6b6b, 0xffa8c8],
      summer: [0xff5d8f, 0xffd93d, 0xffffff, 0x7c5cff, 0xff7a45, 0xff4d6d],
      autumn: [0xff9f43, 0xffd166, 0xd35400, 0xf6e58d, 0xe0663a],
      sunset: [0xff7e5f, 0xfeb47b, 0xffd6a5, 0xe86a92, 0xf7b267]
    },
    stem: {
      spring: [0x4f8a3e, 0x5d9a4a, 0x468038], summer: [0x4a8640, 0x589650, 0x3f7738],
      autumn: [0x6a8a3a, 0x7a9444, 0x5c7c34], sunset: [0x4e7a3a, 0x5c8644, 0x446e33]
    }
  };

  const SPECIES = [
    {
      key: 'oak', ko: '참나무', en: 'Oak', build: buildBranching, windAmp: 1,
      cfg: { trunkH: 3.4, trunkR: 0.46, bend: 0.16, limbs: [3, 5], limbLen: 0.78, tilt: [0.72, 1.12], lenRatio: 0.74, kids: [2, 3], spread: [0.45, 0.92], up: 0.18, depth: [3, 5], leafSize: 0.72, tipClusters: 2, along: 0.6, maxClusters: 290, leafShape: [1, 0.85, 1], bark: 0x6b4a2f }
    },
    {
      key: 'pine', ko: '소나무', en: 'Pine', build: buildPine, windAmp: 0.8,
      cfg: { bark: 0x8a4f30 }
    },
    {
      key: 'cherry', ko: '벚나무', en: 'Cherry', build: buildBranching, windAmp: 1.15,
      cfg: { trunkH: 2.3, trunkR: 0.34, bend: 0.2, limbs: [3, 5], limbLen: 0.9, tilt: [0.95, 1.38], lenRatio: 0.72, kids: [2, 3], spread: [0.5, 0.98], up: 0.06, depth: [3, 5], leafSize: 0.5, tipClusters: 2, along: 0.75, maxClusters: 320, leafShape: [1, 0.9, 1], bark: 0x5d3f33 }
    },
    {
      key: 'maple', ko: '단풍나무', en: 'Maple', build: buildBranching, windAmp: 1.05,
      cfg: { trunkH: 2.4, trunkR: 0.3, bend: 0.14, limbs: [4, 6], limbLen: 0.8, tilt: [0.45, 0.82], lenRatio: 0.72, kids: [2, 3], spread: [0.5, 0.9], up: 0.34, depth: [3, 5], leafSize: 0.55, tipClusters: 2, along: 0.65, maxClusters: 300, leafShape: [1, 0.9, 1], bark: 0x6e4b34 }
    },
    {
      key: 'willow', ko: '버드나무', en: 'Willow', build: buildWillow, windAmp: 1.7,
      cfg: { bark: 0x5f4a36 }
    },
    {
      key: 'palm', ko: '야자수', en: 'Palm', build: buildPalm, windAmp: 1.3,
      cfg: { bark: 0x8a7350 }
    },
    {
      key: 'shrub', ko: '관목', en: 'Shrub', build: buildBranching, windAmp: 0.9,
      cfg: { trunkH: 0.16, trunkR: 0.09, bend: 0.3, limbs: [4, 7], limbLen: 0.75, limbBase: 1.5, tilt: [0.25, 0.7], lenRatio: 0.76, kids: [2, 3], spread: [0.5, 1.0], up: 0.12, depth: [2, 3], leafSize: 0.4, tipClusters: 2, along: 0.7, maxClusters: 130, leafShape: [1, 0.82, 1], bark: 0x5a4530 }
    },
    {
      key: 'rock', ko: '바위', en: 'Rock', build: buildRock, windAmp: 0,
      cfg: {}
    },
    {
      key: 'flower', ko: '꽃밭', en: 'FlowerPatch', build: buildFlowerPatch, windAmp: 2.2,
      cfg: {}
    }
  ];
  const SPECIES_MAP = {};
  SPECIES.forEach(function (s) { SPECIES_MAP[s.key] = s; });

  const SEASON_KO = { spring: '봄', summer: '여름', autumn: '가을', sunset: '노을' };

  const ENV = {
    spring: { top: '#8ec8ff', mid: '#dff1ff', bot: '#fff4f8', fog: '#e3f1ff', sun: 0xfff3e0, sunI: 2.5, hemiSky: 0xdcecff, hemiGround: 0x9cc97c, hemiI: 1.15, sunPos: [7, 15, 6], ground: 0x86bd63, ground2: 0xa6d27c, exposure: 1.05, petal: [0xffc2da, 0xffd6e6, 0xffb0cd] },
    summer: { top: '#3e8ee0', mid: '#a9d9ff', bot: '#e2f4ff', fog: '#cfe9ff', sun: 0xfff6e0, sunI: 2.9, hemiSky: 0xcfe6ff, hemiGround: 0x7fae58, hemiI: 1.1, sunPos: [8, 16, 5], ground: 0x67aa46, ground2: 0x84c05a, exposure: 1.0, petal: [0x9bd06a, 0x8ac35c, 0xb6dc84] },
    autumn: { top: '#7fb2e0', mid: '#f3d3a4', bot: '#ffe9c9', fog: '#f2d6ae', sun: 0xffb56b, sunI: 2.6, hemiSky: 0xffe2bf, hemiGround: 0xa08a4a, hemiI: 1.05, sunPos: [-7, 12, 7], ground: 0xac944c, ground2: 0xc4a75a, exposure: 1.05, petal: [0xe07a33, 0xd45a26, 0xe8a13c] },
    sunset: { top: '#221a48', mid: '#7b3d78', bot: '#ff9d6b', fog: '#c07a76', sun: 0xff9a5c, sunI: 3.0, hemiSky: 0xa48ac4, hemiGround: 0x7a6a52, hemiI: 1.2, sunPos: [-9, 7, -7], ground: 0x7f9650, ground2: 0x94aa5e, exposure: 1.12, petal: [0xf09ab8, 0xf5c27a, 0xdc7a8a] }
  };

  /* ────────── 상태 ────────── */
  const state = {
    mode: 'studio',
    species: 'cherry',
    gardenSpecies: 'oak',
    age: 55, height: 1.0, density: 0.62, lush: 0.72, wind: 0.35,
    season: 'spring', seed: 20261230,
    selectedId: null, moveMode: false
  };
  const MAX_ITEMS = 40;
  const LS_KEY = 'treegarden3d.v1';

  /* ────────── Three.js 기본 ────────── */
  const stageSize = { w: 1, h: 1 };
  let renderer, scene, camera, controls, hemi, sun, groundMesh, groundGeo, plinth, gridHelper, pathGroup, selRing;
  let camTween = null, userMovedCam = false;
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hitPoint = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);

  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) {
    loadingEl.classList.add('hidden');
    fallbackEl.hidden = false;
    toast('WebGL을 켤 수 없어요');
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xdceeff, 22, 70);

  camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400);
  camera.position.set(3, 6, 12);

  controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.085;
  controls.minDistance = 2.2;
  controls.maxDistance = 70;
  controls.maxPolarAngle = Math.PI * 0.492;
  controls.minPolarAngle = 0.06;
  controls.target.set(0, 2.4, 0);
  controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
  controls.addEventListener('start', function () { userMovedCam = true; camTween = null; });

  hemi = new THREE.HemisphereLight(0xdcecff, 0x9cc97c, 1.15);
  scene.add(hemi);

  sun = new THREE.DirectionalLight(0xfff3e0, 2.5);
  sun.position.set(7, 15, 6);
  sun.castShadow = true;
  const isSmall = Math.min(window.innerWidth, window.innerHeight) < 700;
  sun.shadow.mapSize.set(isSmall ? 1024 : 2048, isSmall ? 1024 : 2048);
  sun.shadow.camera.left = -12; sun.shadow.camera.right = 12;
  sun.shadow.camera.top = 12; sun.shadow.camera.bottom = -12;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 60;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  sun.shadow.radius = 2;
  scene.add(sun);
  scene.add(sun.target);

  /* 땅 */
  groundGeo = new THREE.PlaneGeometry(30, 30, 24, 24);
  groundGeo.rotateX(-Math.PI / 2);
  const gCol = new Float32Array(groundGeo.attributes.position.count * 3);
  groundGeo.setAttribute('color', new THREE.BufferAttribute(gCol, 3));
  groundMesh = new THREE.Mesh(groundGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }));
  groundMesh.receiveShadow = true;
  groundMesh.name = 'Lawn';
  scene.add(groundMesh);

  /* 나무 스튜디오 받침 돌 */
  plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(2.2, 2.48, 0.22, 56),
    new THREE.MeshStandardMaterial({ color: 0xcfc8b8, roughness: 0.95 })
  );
  plinth.position.y = -0.09;
  plinth.receiveShadow = true;
  plinth.castShadow = false;
  scene.add(plinth);

  /* 정원 격자 */
  gridHelper = new THREE.GridHelper(16, 32, 0x2f5c40, 0x2f5c40);
  gridHelper.material.transparent = true;
  gridHelper.material.opacity = 0.16;
  gridHelper.material.depthWrite = false;
  gridHelper.position.y = 0.016;
  scene.add(gridHelper);

  /* 정원 돌길 (장식) */
  pathGroup = new THREE.Group();
  pathGroup.name = 'GardenPath';
  (function () {
    const mat = new THREE.MeshStandardMaterial({ color: 0xd9d0bc, roughness: 0.95, flatShading: true });
    const n = 10;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const z = 6.9 - t * 5.7;
      const x = 0.3 + Math.sin(t * Math.PI) * 0.85 - t * 1.55;
      const slab = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.5, 0.08, 7), mat);
      slab.position.set(x + Math.sin(i * 2.3) * 0.1, 0.03, z);
      slab.rotation.y = i * 0.7;
      slab.scale.set(1, 1, 0.82 + 0.2 * Math.sin(i * 1.7));
      slab.receiveShadow = true;
      pathGroup.add(slab);
    }
    const edgeMat = new THREE.MeshStandardMaterial({ color: 0xbfb6a2, roughness: 1 });
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      const z = 6.9 - t * 5.7;
      const x = 0.3 + Math.sin(t * Math.PI) * 0.85 - t * 1.55;
      for (const side of [-1, 1]) {
        const peb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.09 + 0.04 * Math.sin(i * 3 + side), 0), edgeMat);
        peb.position.set(x + side * (0.62 + 0.1 * Math.cos(i)), 0.05, z + 0.15 * side);
        peb.rotation.set(i, i * 2, side);
        peb.receiveShadow = true;
        pathGroup.add(peb);
      }
    }
  })();
  scene.add(pathGroup);

  /* 선택 링 */
  selRing = new THREE.Mesh(
    new THREE.RingGeometry(0.84, 1.0, 44),
    new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false })
  );
  selRing.rotation.x = -Math.PI / 2;
  selRing.position.y = 0.08;
  selRing.visible = false;
  selRing.renderOrder = 3;
  scene.add(selRing);

  /* 그룹 */
  const heroGroup = new THREE.Group(); heroGroup.name = 'Hero';
  const gardenGroup = new THREE.Group(); gardenGroup.name = 'Garden';
  scene.add(heroGroup); scene.add(gardenGroup);

  /* ────────── 잎 지오메트리·재질 ────────── */
  const LEAF_GEO = new THREE.IcosahedronGeometry(1, 1);
  const LEAF_MAT = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  LEAF_MAT.userData.shared = true;

  const windMeshes = [];
  const ONE = new THREE.Vector3(1, 1, 1);

  /* ────────── 기하 도우미 ────────── */
  function pickColor(hexes, rng) {
    const hex = hexes[Math.floor(rng() * hexes.length) % hexes.length];
    const c = new THREE.Color(hex);
    const hsl = { h: 0, s: 0, l: 0 };
    c.getHSL(hsl);
    c.setHSL(
      hsl.h + (rng() - 0.5) * 0.02,
      clamp(hsl.s * (0.9 + 0.2 * rng()), 0, 1),
      clamp(hsl.l * (0.88 + 0.24 * rng()), 0.06, 0.9)
    );
    return c;
  }

  function deviate(dir, angle, azimuth) {
    const d = dir.clone().normalize();
    const helper = Math.abs(d.y) < 0.95 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    const u = new THREE.Vector3().crossVectors(d, helper).normalize();
    const w = new THREE.Vector3().crossVectors(d, u).normalize();
    return d.multiplyScalar(Math.cos(angle))
      .addScaledVector(u, Math.cos(azimuth) * Math.sin(angle))
      .addScaledVector(w, Math.sin(azimuth) * Math.sin(angle))
      .normalize();
  }

  const _dir = new THREE.Vector3(), _mid = new THREE.Vector3(), _quat = new THREE.Quaternion(), _mat4 = new THREE.Matrix4();
  function segment(a, b, r0, r1, radial, geoms) {
    _dir.subVectors(b, a);
    const len = _dir.length();
    if (len < 1e-4) return;
    const g = new THREE.CylinderGeometry(r1, r0, len, radial, 1, false);
    _quat.setFromUnitVectors(UP, _dir.clone().normalize());
    _mid.addVectors(a, b).multiplyScalar(0.5);
    _mat4.compose(_mid, _quat, ONE);
    g.applyMatrix4(_mat4);
    geoms.push(g);
  }

  function mergeGeoms(list) {
    let total = 0;
    const parts = [];
    for (let i = 0; i < list.length; i++) {
      const g = list[i];
      const ng = g.index ? g.toNonIndexed() : g;
      parts.push(ng);
      total += ng.attributes.position.count;
    }
    const pos = new Float32Array(total * 3);
    const nor = new Float32Array(total * 3);
    let o = 0;
    for (let i = 0; i < parts.length; i++) {
      const g = parts[i];
      pos.set(g.attributes.position.array, o * 3);
      if (g.attributes.normal) nor.set(g.attributes.normal.array, o * 3);
      o += g.attributes.position.count;
      g.dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    out.computeBoundingBox();
    return out;
  }

  /* ────────── 절차적 나무 생성기 ────────── */
  function buildBranching(cfg, p, rng, key) {
    const geoms = [], leaves = [];
    let branches = 0;
    const gf = growth(p.age);
    const H = cfg.trunkH * gf * p.height;
    const R = cfg.trunkR * (0.34 + 0.66 * gf) * Math.pow(p.height, 0.55);
    const maxDepth = Math.round(cfg.depth[0] + p.density * (cfg.depth[1] - cfg.depth[0]));
    const pal = LEAF_PAL[key][p.season];

    let pos = new THREE.Vector3(0, 0, 0);
    const dir = new THREE.Vector3((rng() - 0.5) * cfg.bend, 1, (rng() - 0.5) * cfg.bend).normalize();
    let r = R;
    const nSeg = 4;
    for (let i = 0; i < nSeg; i++) {
      dir.x += (rng() - 0.5) * cfg.bend * 0.5;
      dir.z += (rng() - 0.5) * cfg.bend * 0.5;
      dir.normalize();
      const nx = pos.clone().addScaledVector(dir, H / nSeg);
      segment(pos, nx, r, r * 0.84, 9, geoms); branches++;
      pos = nx; r *= 0.84;
    }
    const top = pos.clone();
    const topDir = dir.clone();

    function addCluster(v, scaleMul) {
      const s = cfg.leafSize * (0.5 + 0.65 * p.lush) * (0.42 + 0.58 * gf) * (0.78 + 0.42 * rng()) * (scaleMul || 1);
      const sh = cfg.leafShape;
      leaves.push({
        x: v.x + (rng() - 0.5) * s * 0.5, y: v.y + (rng() - 0.5) * s * 0.4, z: v.z + (rng() - 0.5) * s * 0.5,
        sx: s * sh[0], sy: s * sh[1], sz: s * sh[2],
        rx: (rng() - 0.5) * 0.5, ry: rng() * 6.283, rz: (rng() - 0.5) * 0.5,
        c: pickColor(pal, rng)
      });
    }

    function grow(start, d, len, rad, depth, limit) {
      const end = start.clone().addScaledVector(d, len);
      const mid = start.clone().lerp(end, 0.5);
      mid.x += (rng() - 0.5) * len * 0.16; mid.z += (rng() - 0.5) * len * 0.16;
      const radial = depth < 2 ? 7 : 5;
      segment(start, mid, rad, rad * 0.84, radial, geoms); branches++;
      segment(mid, end, rad * 0.84, rad * 0.64, radial, geoms); branches++;
      const tips = cfg.tipClusters || 2;
      if (depth >= maxDepth || leaves.length >= limit - tips) {
        let n = 1 + Math.floor(rng() * tips + (p.lush > 0.55 ? 1 : 0));
        for (let i = 0; i < n && leaves.length < limit; i++) addCluster(end, 1 - i * 0.14);
        return;
      }
      const kidsBase = cfg.kids[0] + p.density * (cfg.kids[1] - cfg.kids[0]);
      let n = Math.floor(kidsBase + rng());
      if (n < 1) n = 1;
      for (let i = 0; i < n; i++) {
        if (leaves.length >= limit) break;
        const az = rng() * Math.PI * 2;
        const ang = cfg.spread[0] + rng() * (cfg.spread[1] - cfg.spread[0]);
        const cd = deviate(d, ang, az);
        cd.y += cfg.up * (0.4 + 0.6 * gf); cd.normalize();
        grow(end, cd, len * cfg.lenRatio * (0.8 + 0.35 * rng()), rad * 0.64, depth + 1, limit);
      }
      if (depth >= maxDepth - 1 && rng() < (cfg.along || 0.4) && leaves.length < limit) addCluster(end, 0.82);
    }

    const limbsBase = cfg.limbs[0] + p.density * (cfg.limbs[1] - cfg.limbs[0]);
    let limbN = Math.floor(limbsBase + rng() * 0.6);
    if (limbN < 2) limbN = 2;
    const az0 = rng() * Math.PI * 2;
    const limbLen = (cfg.limbBase ? cfg.limbBase * gf * p.height : H * cfg.limbLen) * (0.9 + 0.25 * rng());
    const perLimb = Math.floor(cfg.maxClusters / limbN);
    for (let i = 0; i < limbN; i++) {
      const az = az0 + (i / limbN) * Math.PI * 2 + (rng() - 0.5) * 0.5;
      const tilt = cfg.tilt[0] + rng() * (cfg.tilt[1] - cfg.tilt[0]);
      const d = deviate(topDir, tilt, az);
      // 가지마다 잎 예산을 똑같이 나눠 한쪽으로 쏠리지 않게
      grow(top, d, limbLen, R * 0.72, 0, Math.min(cfg.maxClusters, leaves.length + perLimb + 2));
    }
    return { geoms: geoms, leaves: leaves, branches: branches, bark: cfg.bark };
  }

  function buildPine(cfg, p, rng) {
    const geoms = [], leaves = [];
    let branches = 0;
    const gf = growth(p.age);
    const H = 8.4 * gf * p.height;
    const R = 0.36 * (0.36 + 0.64 * gf) * Math.pow(p.height, 0.5);
    const pal = LEAF_PAL.pine[p.season];
    const nSeg = 6;
    let pos = new THREE.Vector3(0, 0, 0);
    const dir = new THREE.Vector3((rng() - 0.5) * 0.24, 1, (rng() - 0.5) * 0.24).normalize();
    let r = R;
    const pts = [pos.clone()], rads = [r];
    for (let i = 0; i < nSeg; i++) {
      dir.x += (rng() - 0.5) * 0.26; dir.z += (rng() - 0.5) * 0.26; dir.normalize();
      const nx = pos.clone().addScaledVector(dir, H / nSeg);
      segment(pos, nx, r, r * 0.87, 8, geoms); branches++;
      pos = nx; r *= 0.87; pts.push(pos.clone()); rads.push(r);
    }

    function pad(v, size, flat) {
      const s = size * (0.7 + 0.55 * p.lush);
      leaves.push({
        x: v.x, y: v.y, z: v.z,
        sx: s * (0.95 + 0.3 * rng()), sy: s * (flat || 0.36) * (0.85 + 0.3 * rng()), sz: s * (0.9 + 0.3 * rng()),
        rx: (rng() - 0.5) * 0.25, ry: rng() * 6.283, rz: (rng() - 0.5) * 0.25,
        c: pickColor(pal, rng)
      });
    }

    const tiers = Math.max(3, Math.round(4 + p.density * 7));
    for (let t = 0; t < tiers; t++) {
      const f = 0.4 + (t / Math.max(1, tiers - 1)) * 0.54;
      const idx = f * nSeg;
      const i0 = Math.min(nSeg - 1, Math.floor(idx));
      const fr = idx - i0;
      const c = pts[i0].clone().lerp(pts[i0 + 1], fr);
      const rc = rads[i0];
      const arms = 2 + Math.round(rng() * 1.6 + p.density * 1.6);
      const armLen = (1 - f * 0.7) * 1.35 * gf * p.height * (0.72 + 0.45 * rng()) + 0.25;
      const azBase = rng() * Math.PI * 2;
      for (let a = 0; a < arms; a++) {
        const az = azBase + (a / arms) * Math.PI * 2 + (rng() - 0.5) * 0.5;
        const tilt = 1.18 + rng() * 0.26;
        const d = deviate(UP, tilt, az);
        const end = c.clone().addScaledVector(d, armLen);
        end.y += armLen * 0.18 + 0.06;
        const mid = c.clone().lerp(end, 0.52); mid.y += armLen * 0.06;
        const arad = Math.max(0.035, rc * 0.45);
        segment(c, mid, arad, arad * 0.8, 5, geoms); branches++;
        segment(mid, end, arad * 0.8, arad * 0.55, 5, geoms); branches++;
        const size = armLen * 0.62;
        pad(end, size);
        pad(mid, size * 0.78);
        if (rng() < 0.6) {
          const d2 = d.clone().applyAxisAngle(UP, (rng() < 0.5 ? 1 : -1) * (0.5 + rng() * 0.4));
          const sub = end.clone().addScaledVector(d2, armLen * 0.55); sub.y += 0.1;
          segment(end, sub, arad * 0.55, arad * 0.32, 5, geoms); branches++;
          pad(sub, size * 0.72);
        }
        if (leaves.length > 260) break;
      }
      if (leaves.length > 260) break;
    }
    const tp = pts[nSeg];
    pad(tp.clone().add(new THREE.Vector3(0, 0.1, 0)), 0.44 * gf * p.height + 0.16, 0.8);
    pad(tp.clone().add(new THREE.Vector3(0.16, -0.04, 0.1)), 0.32 * gf * p.height + 0.14, 0.62);
    return { geoms: geoms, leaves: leaves, branches: branches, bark: cfg.bark };
  }

  function buildWillow(cfg, p, rng) {
    const geoms = [], leaves = [];
    let branches = 0;
    const gf = growth(p.age);
    const H = 3.1 * gf * p.height;
    const R = 0.4 * (0.36 + 0.64 * gf) * Math.pow(p.height, 0.55);
    const pal = LEAF_PAL.willow[p.season];
    let pos = new THREE.Vector3(0, 0, 0);
    const dir = new THREE.Vector3((rng() - 0.5) * 0.2, 1, (rng() - 0.5) * 0.2).normalize();
    let r = R;
    for (let i = 0; i < 3; i++) {
      dir.x += (rng() - 0.5) * 0.15; dir.z += (rng() - 0.5) * 0.15; dir.normalize();
      const nx = pos.clone().addScaledVector(dir, H / 3);
      segment(pos, nx, r, r * 0.85, 8, geoms); branches++;
      pos = nx; r *= 0.85;
    }
    const top = pos.clone();
    const limbs = Math.round(4 + p.density * 3);
    const az0 = rng() * Math.PI * 2;
    const maxLeaves = 300;
    for (let i = 0; i < limbs; i++) {
      const az = az0 + (i / limbs) * Math.PI * 2 + (rng() - 0.5) * 0.4;
      const d = deviate(UP, 0.55 + rng() * 0.45, az);
      let cur = top.clone();
      const len = H * (0.9 + 0.4 * rng()) / 3;
      let rad = R * 0.68;
      const limbPts = [];
      for (let s = 0; s < 4; s++) {
        d.y -= 0.2 + s * 0.1; d.normalize();
        const nx = cur.clone().addScaledVector(d, len);
        segment(cur, nx, rad, rad * 0.8, s < 2 ? 6 : 4, geoms); branches++;
        cur = nx; rad *= 0.8; limbPts.push(cur.clone());
      }
      const strands = Math.round(10 + p.density * 14);
      for (let k = 0; k < strands && leaves.length < maxLeaves; k++) {
        const t = 0.2 + rng() * 0.8;
        const fi = t * (limbPts.length - 1);
        const j = Math.min(limbPts.length - 2, Math.floor(fi));
        const b = limbPts[j].clone().lerp(limbPts[j + 1], fi - j);
        const off = 0.4 * gf;
        const slen = (1.1 + rng() * 1.7) * gf * p.height * (0.55 + 0.6 * p.lush) + 0.5;
        const thick = (0.13 + 0.09 * p.lush) * (0.5 + 0.5 * gf);
        leaves.push({
          x: b.x + (rng() - 0.5) * off, y: b.y - slen * 0.5 + 0.1, z: b.z + (rng() - 0.5) * off,
          sx: thick, sy: slen * 0.5, sz: thick,
          rx: (rng() - 0.5) * 0.2, ry: rng() * 6.283, rz: (rng() - 0.5) * 0.2,
          c: pickColor(pal, rng)
        });
      }
      if (leaves.length < maxLeaves) {
        const s = 0.6 * (0.5 + 0.6 * p.lush) * (0.5 + 0.5 * gf);
        leaves.push({
          x: limbPts[1].x, y: limbPts[1].y + 0.22, z: limbPts[1].z,
          sx: s, sy: s * 0.7, sz: s, rx: 0, ry: rng() * 6.283, rz: 0, c: pickColor(pal, rng)
        });
      }
    }
    return { geoms: geoms, leaves: leaves, branches: branches, bark: cfg.bark };
  }

  function buildPalm(cfg, p, rng) {
    const geoms = [], leaves = [];
    let branches = 0;
    const gf = growth(p.age);
    const H = 6.2 * gf * p.height;
    const R = 0.26 * (0.5 + 0.5 * gf);
    const pal = LEAF_PAL.palm[p.season];
    const azTrunk = rng() * Math.PI * 2;
    const nSeg = 7;
    let pos = new THREE.Vector3(0, 0, 0);
    let r = R;
    for (let i = 0; i < nSeg; i++) {
      const t = (i + 0.5) / nSeg;
      const tilt = 0.04 + t * t * 0.34 * (0.6 + 0.4 * rng());
      const d = new THREE.Vector3(Math.sin(tilt) * Math.cos(azTrunk), Math.cos(tilt), Math.sin(tilt) * Math.sin(azTrunk));
      const nx = pos.clone().addScaledVector(d, H / nSeg);
      segment(pos, nx, r, r * 0.92, 8, geoms); branches++;
      pos = nx; r *= 0.92;
    }
    const crown = pos.clone();
    segment(crown.clone().add(new THREE.Vector3(0, -0.18, 0)), crown.clone().add(new THREE.Vector3(0, 0.16, 0)), r * 1.5, r * 1.05, 8, geoms);
    const fronds = Math.round(8 + p.density * 6);
    const len0 = 2.1 * Math.pow(Math.max(0.3, gf), 0.55) * p.height * (0.55 + 0.5 * p.lush);
    for (let i = 0; i < fronds; i++) {
      const az = (i / fronds) * Math.PI * 2 + rng() * 0.35;
      const elev0 = 0.52 - (i % 3) * 0.14 + rng() * 0.12;
      const droop = 0.62 + rng() * 0.4;
      const L = len0 * (0.8 + 0.45 * rng());
      const steps = 5;
      let prev = crown.clone();
      for (let s = 1; s <= steps; s++) {
        const tt = s / steps;
        const elev = elev0 - tt * droop * 1.15;
        const dir = new THREE.Vector3(Math.cos(elev) * Math.cos(az), Math.sin(elev), Math.cos(elev) * Math.sin(az));
        const next = prev.clone().addScaledVector(dir, L / steps);
        const mid = prev.clone().lerp(next, 0.5);
        const wdt = (0.17 + 0.1 * p.lush) * (0.55 + 0.45 * gf) * (1.1 - tt * 0.5);
        leaves.push({
          x: mid.x, y: mid.y, z: mid.z,
          sx: wdt, sy: wdt * 0.16, sz: (L / steps) * 0.82,
          look: [next.x, next.y, next.z],
          c: pickColor(pal, rng)
        });
        prev = next;
      }
    }
    return { geoms: geoms, leaves: leaves, branches: branches, bark: cfg.bark };
  }

  function buildRock(cfg, p, rng) {
    const gf = growth(p.age);
    const size = (0.5 + 1.05 * gf) * p.height;
    const n = 1 + Math.round(p.density * 3 + rng() * 0.6);
    const parts = [];
    const seed = rng() * 100;
    for (let i = 0; i < n; i++) {
      const g = new THREE.DodecahedronGeometry(1, 1);
      const pa = g.attributes.position;
      for (let v = 0; v < pa.count; v++) {
        const x = pa.getX(v), y = pa.getY(v), z = pa.getZ(v);
        const k = 1 + 0.16 * Math.sin(x * 3.1 + seed) * Math.sin(y * 2.7 + seed * 1.3) + 0.12 * Math.cos(z * 3.7 + seed * 0.7);
        pa.setXYZ(v, x * k, y * k, z * k);
      }
      const s = size * (i === 0 ? 1 : 0.45 + rng() * 0.35);
      g.scale(s * (0.9 + 0.3 * rng()), s * (0.55 + 0.25 * rng()), s * (0.85 + 0.3 * rng()));
      const a = rng() * Math.PI * 2;
      const dist = i === 0 ? 0 : size * (0.75 + rng() * 0.35);
      g.translate(Math.cos(a) * dist, s * 0.22, Math.sin(a) * dist);
      parts.push(g);
    }
    const col = new THREE.Color(0x8f8d86).lerp(new THREE.Color(0x5f8a4a), p.lush * 0.4);
    return { geoms: parts, leaves: [], branches: 0, bark: col.getHex(), flatBark: true };
  }

  function buildFlowerPatch(cfg, p, rng) {
    const geoms = [], leaves = [];
    let branches = 0;
    const gf = growth(p.age);
    const spread = (0.45 + 0.55 * gf) * p.height * 0.9;
    const count = Math.max(3, Math.round(5 + p.density * 20 + gf * 8));
    const pal = LEAF_PAL.flower[p.season];
    const stemPal = LEAF_PAL.stem[p.season];
    for (let i = 0; i < count; i++) {
      const a = rng() * Math.PI * 2;
      const dist = Math.sqrt(rng()) * spread;
      const bx = Math.cos(a) * dist, bz = Math.sin(a) * dist;
      const h = (0.24 + rng() * 0.32) * (0.55 + 0.55 * gf) * p.height + 0.12;
      const tip = new THREE.Vector3(bx + (rng() - 0.5) * 0.1, h, bz + (rng() - 0.5) * 0.1);
      segment(new THREE.Vector3(bx, 0, bz), tip, 0.016, 0.012, 4, geoms); branches++;
      const bs = (0.075 + 0.075 * p.lush) * (0.7 + 0.5 * rng()) * (0.6 + 0.5 * gf);
      leaves.push({
        x: tip.x, y: tip.y, z: tip.z, sx: bs, sy: bs * 0.72, sz: bs,
        rx: (rng() - 0.5) * 0.4, ry: rng() * 6.283, rz: (rng() - 0.5) * 0.4, c: pickColor(pal, rng)
      });
      if (rng() < 0.62) {
        const ls = bs * 0.82;
        leaves.push({
          x: bx + (tip.x - bx) * 0.45 + (rng() - 0.5) * 0.08, y: h * 0.5, z: bz + (tip.z - bz) * 0.45 + (rng() - 0.5) * 0.08,
          sx: ls, sy: ls * 0.32, sz: ls * 0.85, rx: 0.3, ry: rng() * 6.283, rz: 0, c: pickColor(stemPal, rng)
        });
      }
    }
    return { geoms: geoms, leaves: leaves, branches: branches, bark: 0x4f8a3e };
  }

  /* ────────── 하나의 식물 조립 ────────── */
  const _dummy = new THREE.Object3D();
  function buildSpecies(key, params) {
    const sp = SPECIES_MAP[key] || SPECIES_MAP.oak;
    const rng = mulberry32(params.seed >>> 0);
    const p = { age: params.age, height: params.height, density: params.density, lush: params.lush, season: params.season };
    const res = sp.build(sp.cfg, p, rng, key);

    const group = new THREE.Group();
    group.name = 'TreeGarden3D_' + sp.key;
    let maxY = 0;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity, sumX = 0, sumZ = 0, sumW = 0;

    if (res.geoms.length) {
      const geo = mergeGeoms(res.geoms);
      if (geo.boundingBox) {
        maxY = Math.max(maxY, geo.boundingBox.max.y);
        minX = Math.min(minX, geo.boundingBox.min.x); maxX = Math.max(maxX, geo.boundingBox.max.x);
        minZ = Math.min(minZ, geo.boundingBox.min.z); maxZ = Math.max(maxZ, geo.boundingBox.max.z);
        sumX += (geo.boundingBox.min.x + geo.boundingBox.max.x) * 0.5; sumZ += (geo.boundingBox.min.z + geo.boundingBox.max.z) * 0.5; sumW += 1;
      }
      const mat = new THREE.MeshStandardMaterial({ color: res.bark, roughness: 0.92, metalness: 0, flatShading: !!res.flatBark });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true; mesh.receiveShadow = true;
      mesh.name = sp.en + '_wood';
      group.add(mesh);
    }

    if (res.leaves.length) {
      const n = res.leaves.length;
      const mesh = new THREE.InstancedMesh(LEAF_GEO, LEAF_MAT, n);
      mesh.userData.shared = true;
      mesh.castShadow = true; mesh.receiveShadow = false;
      mesh.name = sp.en + '_foliage';
      const base = new Float32Array(n * 16);
      const phase = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const l = res.leaves[i];
        _dummy.position.set(l.x, l.y, l.z);
        if (l.look) {
          _dummy.lookAt(l.look[0], l.look[1], l.look[2]);
        } else {
          _dummy.rotation.set(l.rx || 0, l.ry || 0, l.rz || 0);
        }
        _dummy.scale.set(l.sx, l.sy, l.sz);
        _dummy.updateMatrix();
        mesh.setMatrixAt(i, _dummy.matrix);
        base.set(_dummy.matrix.elements, i * 16);
        mesh.setColorAt(i, l.c);
        phase[i] = (l.x * 1.7 + l.z * 2.3 + i * 0.37) % 6.283;
        maxY = Math.max(maxY, l.y + Math.abs(l.sy) * 0.9);
        const lr = Math.max(Math.abs(l.sx), Math.abs(l.sz));
        minX = Math.min(minX, l.x - lr); maxX = Math.max(maxX, l.x + lr);
        minZ = Math.min(minZ, l.z - lr); maxZ = Math.max(maxZ, l.z + lr);
        sumX += l.x; sumZ += l.z; sumW += 1;
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      if (mesh.computeBoundingSphere) mesh.computeBoundingSphere();
      const entry = { mesh: mesh, n: n, base: base, phase: phase, ampScale: sp.windAmp };
      mesh.userData._wind = entry;
      windMeshes.push(entry);
      group.add(mesh);
    }

    if (!isFinite(minX)) { minX = -0.5; maxX = 0.5; minZ = -0.5; maxZ = 0.5; }
    const cx = sumW ? sumX / sumW : 0, cz = sumW ? sumZ / sumW : 0;
    const rxz = Math.max(maxX - cx, cx - minX, maxZ - cz, cz - minZ);
    group.userData.stats = { height: maxY, leaves: res.leaves.length, branches: res.branches, species: key, cx: cx, cz: cz, rxz: rxz };
    return group;
  }

  function disposeGroup(group) {
    if (!group) return;
    group.traverse(function (o) {
      if (o.isInstancedMesh) {
        const e = o.userData._wind;
        if (e) {
          const idx = windMeshes.indexOf(e);
          if (idx >= 0) windMeshes.splice(idx, 1);
        }
        if (o.dispose) o.dispose();
      }
      if (o.geometry && !(o.userData && o.userData.shared)) o.geometry.dispose();
      if (o.material && !(o.material.userData && o.material.userData.shared)) o.material.dispose();
    });
  }

  /* ────────── 페탈(떨어지는 꽃잎·나뭇잎) ────────── */
  const PETAL_N = 26;
  const petals = { mesh: null, data: [] };
  function resetPetal(p, initial) {
    const r = Math.sqrt(Math.random()) * 4.4;
    const a = Math.random() * Math.PI * 2;
    p.x = Math.cos(a) * r; p.z = Math.sin(a) * r;
    p.y = initial ? Math.random() * 9 : 6.5 + Math.random() * 4.5;
    p.vy = 0.45 + Math.random() * 0.55;
    p.ph = Math.random() * 6.28;
    p.spin = 1 + Math.random() * 2.5;
    p.s = 0.7 + Math.random() * 0.8;
    return p;
  }
  function initPetals() {
    const g = new THREE.CircleGeometry(0.05, 5);
    const m = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.88, depthWrite: false });
    petals.mesh = new THREE.InstancedMesh(g, m, PETAL_N);
    petals.mesh.frustumCulled = false;
    petals.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    petals.mesh.name = 'Petals';
    for (let i = 0; i < PETAL_N; i++) {
      petals.data.push(resetPetal({}, true));
      petals.mesh.setColorAt(i, new THREE.Color(0xffc2da));
    }
    if (petals.mesh.instanceColor) petals.mesh.instanceColor.needsUpdate = true;
    scene.add(petals.mesh);
  }
  function repaintPetals() {
    if (!petals.mesh) return;
    const cols = ENV[state.season].petal;
    const rng = mulberry32(77 + state.season.length);
    for (let i = 0; i < PETAL_N; i++) petals.mesh.setColorAt(i, new THREE.Color(cols[i % cols.length]));
    if (petals.mesh.instanceColor) petals.mesh.instanceColor.needsUpdate = true;
  }

  /* ────────── 환경(계절) 적용 ────────── */
  let skyTexCache = {};
  function skyTexture(season) {
    if (skyTexCache[season]) return skyTexCache[season];
    const env = ENV[season];
    const c = document.createElement('canvas');
    c.width = 16; c.height = 256;
    const g = c.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0, env.top);
    grd.addColorStop(0.58, env.mid);
    grd.addColorStop(1, env.bot);
    g.fillStyle = grd; g.fillRect(0, 0, 16, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    skyTexCache[season] = tex;
    return tex;
  }

  function paintGround(season) {
    const env = ENV[season];
    const pos = groundGeo.attributes.position;
    const col = groundGeo.attributes.color;
    const c1 = new THREE.Color(env.ground), c2 = new THREE.Color(env.ground2), c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      let n = 0.5 + 0.28 * Math.sin(x * 0.55 + 1.3) * Math.cos(z * 0.62 - 0.4) + 0.16 * Math.sin(x * 1.7 + z * 1.1);
      n = clamp(n, 0, 1);
      c.copy(c1).lerp(c2, n);
      const rad = Math.sqrt(x * x + z * z);
      if (rad > 9) c.multiplyScalar(clamp(1 - (rad - 9) / 8, 0.55, 1));
      col.setXYZ(i, c.r, c.g, c.b);
    }
    col.needsUpdate = true;
  }

  function applyEnvironment() {
    const env = ENV[state.season];
    scene.background = skyTexture(state.season);
    scene.fog.color.set(env.fog);
    hemi.color.set(env.hemiSky);
    hemi.groundColor.set(env.hemiGround);
    hemi.intensity = env.hemiI;
    sun.color.set(env.sun);
    sun.intensity = env.sunI;
    sun.position.set(env.sunPos[0], env.sunPos[1], env.sunPos[2]);
    sun.target.position.set(0, 0, 0);
    renderer.toneMappingExposure = env.exposure;
    paintGround(state.season);
    repaintPetals();
  }

  /* ────────── 히어로(나무 스튜디오) ────────── */
  const hero = { group: null, lastGf: 0, growAnim: null };

  function heroParams() {
    return { age: state.age, height: state.height, density: state.density, lush: state.lush, season: state.season, seed: state.seed };
  }

  function rebuildHero(opts) {
    opts = opts || {};
    const prevGf = hero.lastGf;
    if (hero.group) {
      heroGroup.remove(hero.group);
      disposeGroup(hero.group);
    }
    const g = buildSpecies(state.species, heroParams());
    heroGroup.add(g);
    hero.group = g;
    hero.lastGf = growth(state.age);
    let startK = 1;
    if (opts.grow && prevGf) startK = clamp(prevGf / hero.lastGf, 0.35, 1.2);
    g.scale.setScalar(startK);
    hero.growAnim = startK !== 1 ? { t: 0, dur: 0.55, from: startK, to: 1, nonUniform: false } : null;
    updateStats();
    if (state.mode === 'studio' && !userMovedCam) frameView(!!opts.snap);
  }

  function replayGrowth() {
    if (!hero.group) return;
    hero.growAnim = { t: 0, dur: 2.3, from: 0.06, to: 1, nonUniform: true };
    toast('🌱 씨앗에서 자라나는 중…');
  }

  function updateStats() {
    if (state.mode === 'studio') {
      const g = hero.group;
      if (!g) { statLine.textContent = '—'; return; }
      const s = g.userData.stats;
      statLine.textContent = '높이 ' + s.height.toFixed(1) + ' m · 잎 ' + s.leaves + ' · 가지 ' + s.branches;
    } else {
      let maxH = 0;
      for (let i = 0; i < items.length; i++) {
        if (items[i].group && items[i].group.userData.stats) maxH = Math.max(maxH, items[i].group.userData.stats.height * items[i].s);
      }
      statLine.textContent = '정원 ' + items.length + '개 · 최고 ' + maxH.toFixed(1) + ' m';
    }
  }

  /* ────────── 카메라 프레이밍 ────────── */
  function fitDist(halfW, halfH) {
    const vF = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    const hF = vF * camera.aspect;
    return Math.max(halfH / vF, halfW / hF);
  }
  function frameView(instant) {
    let p1, t1;
    if (state.mode === 'studio') {
      const st = hero.group ? hero.group.userData.stats : { height: 5, cx: 0, cz: 0, rxz: 2.2 };
      const h = st.height;
      const cx = st.cx * 0.78, cz = st.cz * 0.78;
      const halfW = Math.max(st.rxz * 1.1 + 0.45, 1.3);
      const halfH = Math.max(h * 0.58 + 0.3, 1.8);
      const dist = clamp(fitDist(halfW, halfH) * 1.1, 5.2, 70);
      t1 = new THREE.Vector3(cx, Math.max(1.0, h * 0.5), cz);
      const dir = new THREE.Vector3(0.3, 0.36, 0.88).normalize();
      p1 = t1.clone().addScaledVector(dir, dist);
    } else {
      const halfW = clamp(7.2 + (camera.aspect - 0.46) * 3.0, 7.2, 9.4);
      const vF = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
      const hF = vF * camera.aspect;
      const dist = clamp(Math.max(halfW / hF, halfW * 0.75 / vF), 12, 48);
      t1 = new THREE.Vector3(0, 0.9, -0.2);
      const dir = new THREE.Vector3(0.06, 0.64, 0.77).normalize();
      p1 = t1.clone().addScaledVector(dir, dist);
    }
    if (instant) {
      camera.position.copy(p1);
      controls.target.copy(t1);
      controls.update();
      camTween = null;
    } else {
      camTween = { p0: camera.position.clone(), p1: p1, t0: controls.target.clone(), t1: t1, t: 0, dur: 0.7 };
    }
    userMovedCam = false;
  }

  /* ────────── 정원 데이터 ────────── */
  const items = [];
  let nextId = 1;
  let undoStack = [];
  let gardenReady = false;

  const DEFAULT_GARDEN = [
    { sp: 'cherry', x: -3, z: -1.5, rot: 0.4, s: 0.8, age: 52, height: 1.0, density: 0.66, lush: 0.8, seed: 1011 },
    { sp: 'pine', x: 2.8, z: -3.2, rot: 1.2, s: 0.85, age: 58, height: 1, density: 0.6, lush: 0.65, seed: 2022 },
    { sp: 'oak', x: 4.0, z: 1.8, rot: 2.1, s: 0.7, age: 34, height: 0.95, density: 0.6, lush: 0.72, seed: 3033 },
    { sp: 'willow', x: -4.2, z: -4.2, rot: 2.6, s: 0.75, age: 42, height: 1, density: 0.6, lush: 0.72, seed: 4044 },
    { sp: 'maple', x: 0.4, z: -5.0, rot: 0.9, s: 0.72, age: 30, height: 0.95, density: 0.66, lush: 0.82, seed: 5055 },
    { sp: 'shrub', x: -2.2, z: 1.8, rot: 0, s: 0.9, age: 12, height: 0.95, density: 0.7, lush: 0.8, seed: 6066 },
    { sp: 'rock', x: -4.6, z: 2.6, rot: 0.7, s: 0.9, age: 30, height: 0.9, density: 0.4, lush: 0.35, seed: 7077 },
    { sp: 'flower', x: 1.8, z: 3.0, rot: 0, s: 1, age: 22, height: 1, density: 0.72, lush: 0.82, seed: 8088 },
    { sp: 'flower', x: -3.2, z: 4.2, rot: 1.2, s: 1, age: 18, height: 0.95, density: 0.6, lush: 0.8, seed: 9099 }
  ];

  function serializeItem(it) {
    return { sp: it.sp, x: it.x, z: it.z, rot: it.rot, s: it.s, age: it.age, height: it.height, density: it.density, lush: it.lush, seed: it.seed };
  }

  function spawnItem(def) {
    const sp = SPECIES_MAP[def.sp] ? def.sp : 'oak';
    const item = {
      id: nextId++, sp: sp, x: def.x, z: def.z, rot: def.rot || 0, s: def.s || 1,
      age: clamp(def.age, 1, 150), height: clamp(def.height, 0.5, 1.6), density: clamp(def.density, 0.1, 1),
      lush: clamp(def.lush, 0, 1), seed: def.seed >>> 0, swayPhase: Math.random() * 6.28
    };
    const g = buildSpecies(item.sp, { age: item.age, height: item.height, density: item.density, lush: item.lush, season: state.season, seed: item.seed });
    g.position.set(item.x, 0, item.z);
    g.rotation.y = item.rot;
    g.scale.setScalar(item.s);
    g.userData.itemId = item.id;
    g.traverse(function (o) { o.userData.itemId = item.id; });
    item.group = g;
    gardenGroup.add(g);
    items.push(item);
    return item;
  }

  function removeItemObj(item) {
    gardenGroup.remove(item.group);
    disposeGroup(item.group);
    const i = items.indexOf(item);
    if (i >= 0) items.splice(i, 1);
  }

  function removeAllItems() {
    for (let i = items.length - 1; i >= 0; i--) removeItemObj(items[i]);
    items.length = 0;
    state.selectedId = null;
    state.moveMode = false;
  }

  function restoreGarden(defs) {
    removeAllItems();
    for (let i = 0; i < defs.length && i < MAX_ITEMS; i++) spawnItem(defs[i]);
    afterGardenChange();
  }

  function pushUndo() {
    undoStack.push(JSON.stringify(items.map(serializeItem)));
    if (undoStack.length > 50) undoStack.shift();
  }

  function undo() {
    if (!undoStack.length) { toast('되돌릴 것이 없어요'); return; }
    restoreGarden(JSON.parse(undoStack.pop()));
    toast('되돌렸어요');
  }

  function selectedItem() {
    if (state.selectedId == null) return null;
    for (let i = 0; i < items.length; i++) if (items[i].id === state.selectedId) return items[i];
    return null;
  }

  function selectItem(id) {
    state.selectedId = id == null ? null : id;
    if (state.moveMode && state.selectedId == null) state.moveMode = false;
    const it = selectedItem();
    if (it) {
      state.age = Math.round(it.age);
      state.height = +it.height.toFixed(2);
      state.density = +it.density.toFixed(2);
      state.lush = +it.lush.toFixed(2);
      if (state.mode === 'garden') state.gardenSpecies = it.sp;
      syncControls();
    }
    updateGardenUI();
  }

  function snapCoord(v) { return Math.round(v * 2) / 2; }

  function placeAt(speciesKey, x, z, extra, noUndo) {
    if (items.length >= MAX_ITEMS) { toast('정원이 가득 찼어요 (최대 ' + MAX_ITEMS + '개)'); return null; }
    x = clamp(x, -7.25, 7.25); z = clamp(z, -7.25, 7.25);
    const minD = speciesKey === 'flower' ? 0.4 : (speciesKey === 'rock' ? 0.65 : 0.85);
    for (let i = 0; i < items.length; i++) {
      const d = Math.hypot(items[i].x - x, items[i].z - z);
      if (d < minD) { toast('다른 식물과 너무 가까워요'); return null; }
    }
    if (!noUndo) pushUndo();
    const def = Object.assign({
      sp: speciesKey, x: x, z: z,
      rot: Math.round(Math.random() * 12) * Math.PI / 6,
      s: 0.88 + Math.random() * 0.26,
      age: state.age, height: state.height, density: state.density, lush: state.lush,
      seed: (Math.random() * 1e9) >>> 0
    }, extra || {});
    const item = spawnItem(def);
    selectItem(item.id);
    afterGardenChange();
    toast(SPECIES_MAP[item.sp].ko + ' 심었어요');
    return item;
  }

  function deleteSelected() {
    const it = selectedItem();
    if (!it) { toast('먼저 나무를 탭해 선택하세요'); return; }
    pushUndo();
    removeItemObj(it);
    state.selectedId = null;
    state.moveMode = false;
    afterGardenChange();
    toast('삭제했어요');
  }

  function duplicateSelected() {
    const it = selectedItem();
    if (!it) { toast('먼저 나무를 탭해 선택하세요'); return; }
    const spots = [[0.9, 0.9], [-0.9, 0.9], [0.9, -0.9], [-0.9, -0.9], [1.3, 0], [0, 1.3], [-1.3, 0], [0, -1.3]];
    let spot = null;
    for (let k = 0; k < spots.length; k++) {
      const nx = it.x + spots[k][0], nz = it.z + spots[k][1];
      if (Math.abs(nx) > 7.25 || Math.abs(nz) > 7.25) continue;
      let ok = true;
      for (let i = 0; i < items.length; i++) if (Math.hypot(items[i].x - nx, items[i].z - nz) < 0.8) { ok = false; break; }
      if (ok) { spot = [nx, nz]; break; }
    }
    if (!spot) { toast('복제할 빈 자리가 없어요'); return; }
    pushUndo();
    const copy = serializeItem(it);
    copy.x = spot[0]; copy.z = spot[1]; copy.seed = (it.seed + 7919) >>> 0;
    const item = spawnItem(copy);
    selectItem(item.id);
    afterGardenChange();
    toast('복제했어요');
  }

  function rotateSelected(delta) {
    const it = selectedItem();
    if (!it) { toast('먼저 나무를 탭해 선택하세요'); return; }
    pushUndo();
    it.rot += delta;
    it.group.rotation.y = it.rot;
    afterGardenChange();
  }

  function moveSelected(x, z) {
    const it = selectedItem();
    if (!it) return;
    pushUndo();
    it.x = x; it.z = z;
    it.group.position.x = x; it.group.position.z = z;
    state.moveMode = false;
    updateGardenUI();
    afterGardenChange();
    toast('옮겼어요');
  }

  function rebuildSelectedItem() {
    const it = selectedItem();
    if (!it) return;
    it.age = state.age; it.height = state.height; it.density = state.density; it.lush = state.lush;
    const idx = items.indexOf(it);
    gardenGroup.remove(it.group);
    disposeGroup(it.group);
    const g = buildSpecies(it.sp, { age: it.age, height: it.height, density: it.density, lush: it.lush, season: state.season, seed: it.seed });
    g.position.set(it.x, 0, it.z);
    g.rotation.y = it.rot;
    g.scale.setScalar(it.s);
    g.userData.itemId = it.id;
    g.traverse(function (o) { o.userData.itemId = it.id; });
    it.group = g;
    gardenGroup.add(g);
    if (idx >= 0) items[idx] = it;
    updateStats();
    saveSoon();
  }

  function rebuildAllGardenItems() {
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      gardenGroup.remove(it.group);
      disposeGroup(it.group);
      const g = buildSpecies(it.sp, { age: it.age, height: it.height, density: it.density, lush: it.lush, season: state.season, seed: it.seed });
      g.position.set(it.x, 0, it.z);
      g.rotation.y = it.rot;
      g.scale.setScalar(it.s);
      g.userData.itemId = it.id;
      g.traverse(function (o) { o.userData.itemId = it.id; });
      it.group = g;
      gardenGroup.add(g);
    }
  }

  function afterGardenChange() {
    updateGardenUI();
    updateStats();
    saveSoon();
  }

  function updateGardenUI() {
    const it = selectedItem();
    const has = !!it;
    const ids = ['btnMove', 'btnRotL', 'btnRotR', 'btnDup', 'btnDel'];
    for (let i = 0; i < ids.length; i++) $('#' + ids[i]).disabled = !has;
    $('#btnMove').setAttribute('aria-pressed', state.moveMode ? 'true' : 'false');
    $('#btnUndo').disabled = undoStack.length === 0;
    $('#gardenStat').textContent = items.length + '개 · 최대 ' + MAX_ITEMS;
    const palHint = $('#paletteHint');
    if (state.mode === 'garden') {
      if (it) palHint.textContent = '선택: ' + SPECIES_MAP[it.sp].ko + ' · ' + Math.round(it.age) + '년';
      else palHint.textContent = '땅을 탭해 ' + SPECIES_MAP[state.gardenSpecies].ko + ' 심기';
    } else {
      palHint.textContent = '탭하면 바로 바뀝니다';
    }
    const clearBtn = $('#btnClear');
    if (clearBtn) clearBtn.disabled = items.length === 0;
  }

  /* ────────── 저장 ────────── */
  let saveTimer = 0;
  function saveSoon() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveState, 350);
  }
  function saveState() {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({
        v: 1,
        settings: {
          mode: state.mode, species: state.species, gardenSpecies: state.gardenSpecies,
          age: state.age, height: state.height, density: state.density, lush: state.lush, wind: state.wind, season: state.season
        },
        garden: items.map(serializeItem)
      }));
    } catch (e) { /* 저장소를 못 쓰면 그냥 넘어감 */ }
  }
  let savedGarden = null;
  function loadSaved() {
    let raw = null;
    try { raw = localStorage.getItem(LS_KEY); } catch (e) { return; }
    if (!raw) return;
    try {
      const data = JSON.parse(raw);
      if (!data || typeof data !== 'object') return;
      const s = data.settings || {};
      if (SPECIES_MAP[s.species]) state.species = s.species;
      if (SPECIES_MAP[s.gardenSpecies]) state.gardenSpecies = s.gardenSpecies;
      if (s.season && ENV[s.season]) state.season = s.season;
      if (isFinite(s.age)) state.age = clamp(Math.round(s.age), 1, 150);
      if (isFinite(s.height)) state.height = clamp(+s.height, 0.5, 1.6);
      if (isFinite(s.density)) state.density = clamp(+s.density, 0.1, 1);
      if (isFinite(s.lush)) state.lush = clamp(+s.lush, 0, 1);
      if (isFinite(s.wind)) state.wind = clamp(+s.wind, 0, 1);
      if (Array.isArray(data.garden)) {
        savedGarden = data.garden.filter(function (d) { return d && SPECIES_MAP[d.sp] && isFinite(d.x) && isFinite(d.z); }).slice(0, MAX_ITEMS);
      }
    } catch (e) { /* 깨진 저장은 무시 */ }
  }

  /* ────────── 모드 전환 ────────── */
  function setMode(mode) {
    state.mode = mode === 'garden' ? 'garden' : 'studio';
    appEl.dataset.mode = state.mode;
    heroGroup.visible = state.mode === 'studio';
    gardenGroup.visible = state.mode === 'garden';
    plinth.visible = state.mode === 'studio';
    gridHelper.visible = state.mode === 'garden';
    pathGroup.visible = state.mode === 'garden';
    selRing.visible = false;
    $('#tabStudio').setAttribute('aria-selected', state.mode === 'studio' ? 'true' : 'false');
    $('#tabGarden').setAttribute('aria-selected', state.mode === 'garden' ? 'true' : 'false');
    $('#gardenBar').hidden = state.mode !== 'garden';
    $('#speciesTitle').textContent = state.mode === 'studio' ? '나무·식물 종류' : '정원에 심을 종류';

    if (state.mode === 'garden' && !gardenReady) {
      gardenReady = true;
      restoreGarden(savedGarden && savedGarden.length ? savedGarden : DEFAULT_GARDEN);
      undoStack = [];
    }
    state.moveMode = false;
    syncControls();
    updateStats();
    updateGardenUI();
    frameView(false);
    saveSoon();
  }

  /* ────────── UI 동기화 ────────── */
  function syncControls() {
    snippet.sAge.value = state.age;
    snippet.sHeight.value = Math.round(state.height * 100);
    snippet.sDensity.value = Math.round(state.density * 100);
    snippet.sLush.value = Math.round(state.lush * 100);
    snippet.sWind.value = Math.round(state.wind * 100);
    snippet.vAge.textContent = state.age + '년';
    snippet.vHeight.textContent = Math.round(state.height * 100) + '%';
    snippet.vDensity.textContent = Math.round(state.density * 100) + '%';
    snippet.vLush.textContent = Math.round(state.lush * 100) + '%';
    snippet.vWind.textContent = Math.round(state.wind * 100) + '%';
    const activeSp = state.mode === 'studio' ? state.species : (selectedItem() ? selectedItem().sp : state.gardenSpecies);
    $$('.sp-chip').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.species === activeSp ? 'true' : 'false'); });
    $$('#seasonRow button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.season === state.season ? 'true' : 'false'); });
    $('#seasonHint').textContent = SEASON_KO[state.season];
  }

  /* ────────── 키워드 해석 ────────── */
  function applyKeywords(text) {
    const raw = String(text || '').trim();
    if (!raw) { toast('예: 100년 된 벚나무, windy pine'); return false; }
    const t = raw.toLowerCase();
    const found = [];
    let species = null;
    const spWords = [
      ['cherry', ['벚나무', '벚꽃', '벚', 'cherry', 'blossom', 'sakura']],
      ['maple', ['단풍나무', '단풍', 'maple']],
      ['pine', ['소나무', '송나무', 'pine']],
      ['willow', ['버드나무', '버들', 'willow']],
      ['palm', ['야자수', '야자', 'palm']],
      ['shrub', ['관목', '덤불', 'shrub', 'bush']],
      ['rock', ['바위', '돌', 'rock', 'boulder', 'stone']],
      ['flower', ['꽃밭', '꽃', 'flower', 'flowers']],
      ['oak', ['참나무', '오크', 'oak']]
    ];
    for (let i = 0; i < spWords.length; i++) {
      const words = spWords[i][1];
      for (let k = 0; k < words.length; k++) {
        if (t.indexOf(words[k]) >= 0) { species = spWords[i][0]; found.push(SPECIES_MAP[species].ko); break; }
      }
      if (species) break;
    }
    let age = null;
    const m = t.match(/(\d{1,3})\s*(년|살|년생|years?|yrs?)/);
    if (m) { age = clamp(parseInt(m[1], 10), 1, 150); found.push(age + '년'); }
    else if (/(고목|오래된|오래 산|ancient|old tree|\bold\b)/.test(t)) { age = 120; found.push('120년'); }
    else if (/(묘목|어린|새싹|young|sapling|baby)/.test(t)) { age = 4; found.push('4년'); }
    else if (/(다 자란|성목|mature|full.?grown)/.test(t)) { age = 100; found.push('100년'); }

    let season = null;
    if (/(노을|석양|저녁|일몰|sunset|dusk|golden hour|sunrise|dawn)/.test(t)) season = 'sunset';
    else if (/(가을|autumn|fall\b)/.test(t)) season = 'autumn';
    else if (/(여름|summer)/.test(t)) season = 'summer';
    else if (/(봄|spring|blooming)/.test(t)) season = 'spring';
    if (season) found.push(SEASON_KO[season]);

    let wind = null;
    if (/(강풍|거센|휘몰|storm|strong wind|gusty|very windy)/.test(t)) wind = 0.95;
    else if (/(산들|솔솔|breeze|gentle wind|light wind)/.test(t)) wind = 0.28;
    else if (/(고요|잔잔|무풍|calm|windless|still)/.test(t)) wind = 0.02;
    else if (/(바람|wind)/.test(t)) wind = 0.7;
    if (wind != null) found.push('바람 ' + Math.round(wind * 100) + '%');

    let height = null;
    if (/(거대|웅장|giant|huge|massive|enormous)/.test(t)) height = 1.55;
    else if (/(큰|커다란|키 큰|tall|big|large)/.test(t)) height = 1.3;
    else if (/(작은|아담|소형|small|little|short|mini)/.test(t)) height = 0.62;
    if (height != null) found.push('키 ' + Math.round(height * 100) + '%');

    let density = null;
    if (/(빽빽|촘촘|dense|thick|bushy)/.test(t)) density = 0.95;
    else if (/(듬성|sparse|thin)/.test(t)) density = 0.25;
    if (density != null) found.push('가지 ' + Math.round(density * 100) + '%');

    let lush = null;
    if (/(풍성|무성|lush|leafy|plentiful)/.test(t)) lush = 0.95;
    else if (/(앙상|bare|naked)/.test(t)) lush = 0.12;
    if (lush != null) found.push('잎 ' + Math.round(lush * 100) + '%');

    if (!found.length) {
      toast('못 알아들었어요. 예: "100년 된 벚나무", "windy pine", "가을 단풍나무"');
      return false;
    }

    if (species) {
      if (state.mode === 'studio') state.species = species;
      state.gardenSpecies = species;
    }
    if (age != null) state.age = age;
    if (height != null) state.height = height;
    if (density != null) state.density = density;
    if (lush != null) state.lush = lush;
    if (wind != null) state.wind = wind;
    if (season) { state.season = season; applyEnvironment(); }

    syncControls();
    saveSoon();

    if (state.mode === 'studio') {
      rebuildHero({ grow: age != null });
      if (species) frameView(false);
      toast('적용: ' + found.join(' · '));
      updateGardenUI();
    } else {
      if (season) { rebuildAllGardenItems(); rebuildHero({ grow: false }); }
      if (selectedItem()) rebuildSelectedItem();
      updateStats();
      toast('정원 설정에 적용: ' + found.join(' · '));
      updateGardenUI();
    }
    return true;
  }

  /* ────────── 내보내기 ────────── */
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function timestampName(ext) {
    const d = new Date();
    return 'treegarden-3d-' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '-' + pad2(d.getHours()) + pad2(d.getMinutes()) + pad2(d.getSeconds()) + '.' + ext;
  }
  function downloadBlob(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name; a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); if (a.parentNode) a.parentNode.removeChild(a); }, 2000);
  }

  function capturePNG() {
    const w = Math.max(1, stageSize.w), h = Math.max(1, stageSize.h);
    const scale = Math.min(2, 2400 / Math.max(w, h));
    const rw = Math.round(w * scale), rh = Math.round(h * scale);
    let off = null;
    try {
      off = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
      off.setPixelRatio(1);
      off.setSize(rw, rh, false);
      off.outputColorSpace = THREE.SRGBColorSpace;
      off.toneMapping = renderer.toneMapping;
      off.toneMappingExposure = renderer.toneMappingExposure;
      off.shadowMap.enabled = true;
      off.shadowMap.type = THREE.PCFSoftShadowMap;
      const cam2 = camera.clone();
      cam2.aspect = rw / rh;
      cam2.updateProjectionMatrix();
      off.render(scene, cam2);
      const url = off.domElement.toDataURL('image/png');
      off.dispose();
      if (off.forceContextLoss) off.forceContextLoss();
      off = null;
      const bin = atob(url.split(',')[1]);
      const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      downloadBlob(new Blob([arr], { type: 'image/png' }), timestampName('png'));
      toast('📸 PNG 저장 (' + rw + '×' + rh + ')');
    } catch (e) {
      if (off) { try { off.dispose(); } catch (e2) {} }
      try {
        renderer.render(scene, camera);
        const url2 = renderer.domElement.toDataURL('image/png');
        const bin2 = atob(url2.split(',')[1]);
        const arr2 = new Uint8Array(bin2.length);
        for (let i = 0; i < bin2.length; i++) arr2[i] = bin2.charCodeAt(i);
        downloadBlob(new Blob([arr2], { type: 'image/png' }), timestampName('png'));
        toast('📸 PNG 저장');
      } catch (e3) {
        toast('PNG 저장에 실패했어요');
      }
    }
  }

  function exportGLB() {
    const target = state.mode === 'studio' ? heroGroup : gardenGroup;
    if (state.mode === 'garden' && !items.length) { toast('내보낼 식물이 없어요'); return; }
    if (hero.growAnim) {
      hero.growAnim = null;
      if (hero.group) hero.group.scale.setScalar(1);
      for (let i = 0; i < items.length; i++) items[i].group.rotation.x = 0;
    }
    toast('📦 GLB 만드는 중…');
    let exporter;
    try { exporter = new window.GLTFExporter(); } catch (e) { toast('GLB 내보내기를 쓸 수 없어요'); return; }
    exporter.parse(target, function (result) {
      try {
        if (result instanceof ArrayBuffer) {
          downloadBlob(new Blob([result], { type: 'model/gltf-binary' }), timestampName('glb'));
        } else {
          downloadBlob(new Blob([JSON.stringify(result)], { type: 'model/gltf+json' }), timestampName('gltf'));
        }
        toast('📦 GLB 저장 완료 (' + Math.round((result.byteLength || 0) / 1024) + ' KB)');
      } catch (e) { toast('GLB 저장에 실패했어요'); }
    }, function (err) {
      if (window.console) console.warn('[TreeGarden] GLB export failed', err);
      toast('GLB 내보내기에 실패했어요');
    }, { binary: true, onlyVisible: true });
  }

  /* ────────── 탭(배치·선택) ────────── */
  function setPointerFromEvent(cx, cy) {
    const r = canvas.getBoundingClientRect();
    pointer.x = ((cx - r.left) / r.width) * 2 - 1;
    pointer.y = -((cy - r.top) / r.height) * 2 + 1;
  }
  function groundPoint() {
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.ray.intersectPlane(groundPlane, hitPoint);
    if (!hit) return null;
    if (Math.abs(hit.x) > 7.25 || Math.abs(hit.z) > 7.25) return null;
    return { x: hit.x, z: hit.z };
  }
  function onTap(cx, cy) {
    if (state.mode !== 'garden') return;
    setPointerFromEvent(cx, cy);
    raycaster.setFromCamera(pointer, camera);
    if (state.moveMode && selectedItem()) {
      const gp = groundPoint();
      if (gp) moveSelected(snapCoord(gp.x), snapCoord(gp.z));
      else toast('정원 안쪽 땅을 탭하세요');
      return;
    }
    const hits = raycaster.intersectObjects(gardenGroup.children, true);
    if (hits.length) {
      let o = hits[0].object, id = null;
      while (o) {
        if (o.userData && o.userData.itemId != null) { id = o.userData.itemId; break; }
        o = o.parent;
      }
      if (id != null) { selectItem(id); return; }
    }
    const gp = groundPoint();
    if (!gp) { selectItem(null); return; }
    placeAt(state.gardenSpecies, snapCoord(gp.x), snapCoord(gp.z));
  }

  let pdown = null;
  canvas.addEventListener('pointerdown', function (e) {
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
    pdown = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
  });
  canvas.addEventListener('pointerup', function (e) {
    if (!pdown || pdown.id !== e.pointerId) return;
    const dx = e.clientX - pdown.x, dy = e.clientY - pdown.y;
    const d = Math.hypot(dx, dy), dt = performance.now() - pdown.t;
    pdown = null;
    if (d < 9 && dt < 650) onTap(e.clientX, e.clientY);
  });
  canvas.addEventListener('pointercancel', function () { pdown = null; });

  /* ────────── 이벤트 연결 ────────── */
  $('#modeTabs').addEventListener('click', function (e) {
    const b = e.target.closest ? e.target.closest('button[data-mode]') : null;
    if (!b) return;
    setMode(b.dataset.mode);
  });

  $('#speciesGrid').addEventListener('click', function (e) {
    const b = e.target.closest ? e.target.closest('.sp-chip') : null;
    if (!b) return;
    const key = b.dataset.species;
    if (!SPECIES_MAP[key]) return;
    if (state.mode === 'studio') {
      if (state.species === key) return;
      const prev = state.species;
      state.species = key;
      state.seed = (state.seed + 977) >>> 0;
      rebuildHero({ grow: false });
      syncControls();
      frameView(false);
      saveSoon();
    } else {
      state.gardenSpecies = key;
      const it = selectedItem();
      if (it && it.sp !== key) {
        // 선택한 식물의 종류 바꾸기
        pushUndo();
        const keep = serializeItem(it);
        removeItemObj(it);
        state.selectedId = null;
        placeAt(key, keep.x, keep.z, { rot: keep.rot, s: keep.s, age: keep.age, height: keep.height, density: keep.density, lush: keep.lush, seed: keep.seed }, true);
      }
      syncControls();
      updateGardenUI();
    }
  });

  function bindSlider(input, key, toState) {
    input.addEventListener('input', function () {
      const v = parseFloat(input.value);
      state[key] = toState(v);
      // 라벨
      snippet['v' + key.charAt(0).toUpperCase() + key.slice(1)].textContent = key === 'age' ? state.age + '년' : Math.round(state[key] * 100) + '%';
      if (state.mode === 'studio') {
        scheduleHeroRebuild(key === 'age');
      } else {
        if (selectedItem()) { noteItemEdit(); scheduleSelectedRebuild(); }
        saveSoon();
      }
    });
  }
  const slKeys = [['sAge', 'age', function (v) { return Math.round(v); }], ['sHeight', 'height', function (v) { return v / 100; }], ['sDensity', 'density', function (v) { return v / 100; }], ['sLush', 'lush', function (v) { return v / 100; }], ['sWind', 'wind', function (v) { return v / 100; }]];
  slKeys.forEach(function (k) { bindSlider($('#' + k[0]), k[1], k[2]); });

  let heroDirty = false, heroGrowNext = false, itemDirty = false, rafPending = false;
  function scheduleHeroRebuild(grow) { heroDirty = true; if (grow) heroGrowNext = true; if (!rafPending) { rafPending = true; requestAnimationFrame(flushRebuilds); } }
  function scheduleSelectedRebuild() { itemDirty = true; if (!rafPending) { rafPending = true; requestAnimationFrame(flushRebuilds); } }
  function flushRebuilds() {
    rafPending = false;
    if (heroDirty) { heroDirty = false; const g = heroGrowNext; heroGrowNext = false; rebuildHero({ grow: g }); }
    if (itemDirty) { itemDirty = false; rebuildSelectedItem(); }
  }
  let itemEditSnapshotPending = false, itemEditTimer = 0;
  function noteItemEdit() {
    if (itemEditSnapshotPending) { clearTimeout(itemEditTimer); itemEditTimer = setTimeout(function () { itemEditSnapshotPending = false; }, 500); return; }
    pushUndo();
    itemEditSnapshotPending = true;
    itemEditTimer = setTimeout(function () { itemEditSnapshotPending = false; }, 500);
  }

  $('#seasonRow').addEventListener('click', function (e) {
    const b = e.target.closest ? e.target.closest('button[data-season]') : null;
    if (!b) return;
    const season = b.dataset.season;
    if (!ENV[season] || season === state.season) return;
    state.season = season;
    applyEnvironment();
    rebuildHero({ grow: false });
    if (gardenReady) rebuildAllGardenItems();
    syncControls();
    updateStats();
    saveSoon();
    toast(SEASON_KO[season] + ' 분위기로 바꿨어요');
  });

  $('#kwForm').addEventListener('submit', function (e) {
    e.preventDefault();
    const v = $('#kwInput').value;
    if (applyKeywords(v)) updateGardenUI();
  });
  $('#kwPresets').addEventListener('click', function (e) {
    const b = e.target.closest ? e.target.closest('button[data-kw]') : null;
    if (!b) return;
    $('#kwInput').value = b.dataset.kw;
    if (applyKeywords(b.dataset.kw)) updateGardenUI();
  });

  $('#btnGrow').addEventListener('click', replayGrowth);
  $('#btnPlant').addEventListener('click', function () {
    const def = { sp: state.species, age: state.age, height: state.height, density: state.density, lush: state.lush, seed: state.seed };
    // 빈 자리 찾기
    const spots = [[0, 1.5], [1.5, 0.5], [-1.5, 0.5], [0, -1.5], [2.5, 2], [-2.5, 2], [2.5, -2], [-2.5, -2], [0, 3.5], [3.5, 0]];
    let spot = null;
    for (let i = 0; i < spots.length; i++) {
      let ok = true;
      for (let k = 0; k < items.length; k++) if (Math.hypot(items[k].x - spots[i][0], items[k].z - spots[i][1]) < 1.3) { ok = false; break; }
      if (ok) { spot = spots[i]; break; }
    }
    if (!spot) { toast('정원에 빈 자리가 없어요'); return; }
    setMode('garden');
    if (!gardenReady) { gardenReady = true; restoreGarden(savedGarden && savedGarden.length ? savedGarden : DEFAULT_GARDEN); }
    pushUndo();
    const item = placeAt(def.sp, spot[0], spot[1], { rot: 0, s: 1 }, true);
    if (item) toast(SPECIES_MAP[def.sp].ko + '를 정원에 심었어요');
  });

  $('#btnUndo').addEventListener('click', undo);
  $('#btnMove').addEventListener('click', function () {
    if (!selectedItem()) return;
    state.moveMode = !state.moveMode;
    updateGardenUI();
    toast(state.moveMode ? '옮길 자리를 땅에서 탭하세요' : '이동 취소');
  });
  $('#btnRotL').addEventListener('click', function () { rotateSelected(-Math.PI / 12); });
  $('#btnRotR').addEventListener('click', function () { rotateSelected(Math.PI / 12); });
  $('#btnDup').addEventListener('click', duplicateSelected);
  $('#btnDel').addEventListener('click', deleteSelected);
  $('#btnClear').addEventListener('click', function () {
    if (!items.length) return;
    pushUndo();
    removeAllItems();
    afterGardenChange();
    toast('정원을 비웠어요 (실행취소 가능)');
  });

  $('#btnPng').addEventListener('click', capturePNG);
  $('#btnGlb').addEventListener('click', exportGLB);

  sheetToggle.addEventListener('click', function () {
    const collapsed = panelEl.classList.toggle('collapsed');
    sheetToggle.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    $('.sheet-label').textContent = collapsed ? '설정 펼치기' : '설정 접기';
    setTimeout(function () { resize(); }, 30);
    setTimeout(function () { resize(); }, 260);
  });

  /* ────────── 크기·리사이즈 ────────── */
  function resize() {
    const w = stage.clientWidth || window.innerWidth;
    const h = stage.clientHeight || window.innerHeight;
    stageSize.w = w; stageSize.h = h;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (!userMovedCam) frameView(true);
  }
  let resizeTimer = 0;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 80);
  });
  // 패널을 펼치거나 접을 때 3D 무대 높이가 바뀌므로 즉시 다시 맞춥니다.
  if (window.ResizeObserver) {
    let lastW = 0, lastH = 0;
    const ro = new ResizeObserver(function () {
      const w = stage.clientWidth, h = stage.clientHeight;
      if (w === lastW && h === lastH) return;
      lastW = w; lastH = h;
      resize();
    });
    ro.observe(stage);
  }
  if (window.visualViewport) window.visualViewport.addEventListener('resize', function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(resize, 120); });

  /* ────────── 애니메이션 루프 ────────── */
  const clock = new THREE.Clock();
  let time = 0;
  let windDirty = false;
  function updateWind() {
    const w = state.wind;
    if (w <= 0.005) {
      if (windDirty) {
        for (let i = 0; i < windMeshes.length; i++) {
          const e = windMeshes[i];
          e.mesh.instanceMatrix.array.set(e.base);
          e.mesh.instanceMatrix.needsUpdate = true;
        }
        windDirty = false;
      }
    } else {
      windDirty = true;
      for (let i = 0; i < windMeshes.length; i++) {
        const e = windMeshes[i];
        const arr = e.mesh.instanceMatrix.array, base = e.base, n = e.n;
        const amp = w * 0.085 * e.ampScale;
        for (let k = 0; k < n; k++) {
          const o = k * 16, ph = e.phase[k];
          arr[o + 12] = base[o + 12] + Math.sin(time * 2.1 + ph) * amp;
          arr[o + 13] = base[o + 13] + Math.sin(time * 3.1 + ph * 1.7) * amp * 0.35;
          arr[o + 14] = base[o + 14] + Math.cos(time * 1.7 + ph * 1.3) * amp * 0.8;
        }
        e.mesh.instanceMatrix.needsUpdate = true;
      }
    }
    // 나무 전체가 바람에 살짝 기우는 흔들림
    const sw = w * 0.014;
    if (state.mode === 'studio' && hero.group) {
      hero.group.rotation.z = Math.sin(time * 1.25) * sw;
      hero.group.rotation.x = Math.cos(time * 1.05) * sw * 0.7;
    }
    if (state.mode === 'garden') {
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        it.group.rotation.z = Math.sin(time * 1.25 + it.swayPhase) * sw;
        it.group.rotation.x = Math.cos(time * 1.05 + it.swayPhase * 1.3) * sw * 0.7;
      }
    }
  }

  function updatePetals(dt) {
    if (!petals.mesh) return;
    const d = petals.data;
    for (let i = 0; i < PETAL_N; i++) {
      const p = d[i];
      p.y -= p.vy * dt;
      p.x += Math.sin(time * 1.1 + p.ph) * 0.35 * dt;
      p.z += Math.cos(time * 0.9 + p.ph * 1.4) * 0.3 * dt;
      if (p.y < 0.04) resetPetal(p, false);
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(time * p.spin + p.ph, time * p.spin * 0.7, p.ph);
      _dummy.scale.set(p.s, p.s, p.s);
      _dummy.updateMatrix();
      petals.mesh.setMatrixAt(i, _dummy.matrix);
    }
    petals.mesh.instanceMatrix.needsUpdate = true;
  }

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    time += dt;

    if (camTween) {
      camTween.t += dt / camTween.dur;
      const k = Math.min(1, camTween.t);
      const e = 1 - Math.pow(1 - k, 3);
      camera.position.lerpVectors(camTween.p0, camTween.p1, e);
      controls.target.lerpVectors(camTween.t0, camTween.t1, e);
      if (k >= 1) camTween = null;
    }
    controls.update();

    if (hero.growAnim && hero.group) {
      hero.growAnim.t += dt;
      const k = Math.min(1, hero.growAnim.t / hero.growAnim.dur);
      const e = 1 - Math.pow(1 - k, 3);
      const v = hero.growAnim.from + (hero.growAnim.to - hero.growAnim.from) * e;
      if (hero.growAnim.nonUniform) hero.group.scale.set(0.45 + 0.55 * v, v, 0.45 + 0.55 * v);
      else hero.group.scale.setScalar(v);
      if (k >= 1) hero.growAnim = null;
    }

    updateWind();
    updatePetals(dt);

    if (state.mode === 'garden') {
      const it = selectedItem();
      if (it) {
        selRing.visible = true;
        selRing.position.set(it.x, 0.08, it.z);
        const base = it.sp === 'flower' ? 0.62 : (it.sp === 'rock' ? 0.9 : 0.82 * it.s);
        const k = base * (0.92 + 0.08 * Math.sin(time * 5));
        selRing.scale.set(k, k, 1);
        selRing.rotation.z = time * 0.5;
      } else {
        selRing.visible = false;
      }
    }

    renderer.render(scene, camera);
  }

  /* ────────── 시작 ────────── */
  loadSaved();
  applyEnvironment();
  initPetals();
  repaintPetals();
  rebuildHero({ grow: false });
  syncControls();
  updateGardenUI();
  resize();
  appEl.dataset.mode = 'studio';
  plinth.visible = true;
  gridHelper.visible = false;
  pathGroup.visible = false;
  $('#gardenBar').hidden = true;
  // 모바일에서는 패널을 접은 상태로 시작해 3D 화면을 크게
  if (window.innerWidth <= 860) {
    panelEl.classList.add('collapsed');
    sheetToggle.setAttribute('aria-expanded', 'false');
    $('.sheet-label').textContent = '설정 펼치기';
  }
  requestAnimationFrame(function () {
    resize();
    frameView(true);
    renderer.render(scene, camera);
    loadingEl.classList.add('hidden');
    animate();
  });

  /* 서비스워커 */
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    });
  }

  /* 검증용 훅 */
  window.__tg = {
    state: state,
    items: items,
    buildSpecies: buildSpecies,
    rebuildHero: rebuildHero,
    applyKeywords: applyKeywords,
    applyEnvironment: applyEnvironment,
    setMode: setMode,
    placeAt: placeAt,
    selectItem: selectItem,
    rotateSelected: rotateSelected,
    deleteSelected: deleteSelected,
    duplicateSelected: duplicateSelected,
    undo: undo,
    exportGLB: exportGLB,
    capturePNG: capturePNG,
    frameView: frameView,
    heroGroup: heroGroup,
    gardenGroup: gardenGroup,
    camera: camera,
    scene: scene,
    renderer: renderer,
    undoStackSize: function () { return undoStack.length; },
    stats: function () { return hero.group ? hero.group.userData.stats : null; }
  };
})();
