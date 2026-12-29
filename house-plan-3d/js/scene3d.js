/* =====================================================================
   하우스 플랜 3D — Three.js 3D 미리보기 & 태양 일조 시뮬레이션 (js/scene3d.js)
   · 방·벽·창호·문·지붕·층을 평면 데이터에서 실시간 생성
   · 계절(하지/춘추분/동지) × 시각(06~18시) 태양 고도·방위 → 실시간 그림자
   · 나침반 방위(0~359°)로 건물 회전, OrbitControls 드래그·줌
   ===================================================================== */
import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { ROOM_TYPES, ROOF_TYPES, SEASONS, DIR_LABEL } from './data.js';
import {
  DIRS, OPP, isOutdoor, activeRooms, exteriorIntervals, neighborsOnSide, sideCoord,
  openingInterval, sideStart, boundsOf, roofBlocks, openingExterior
} from './geom.js';
import { solarPosition } from './analysis.js';

const WALL_EXT = 0xF5EEE0;
const WALL_INT = 0xEDE4D3;
const FOUND = 0xC7BFB0;
const ROOF_COL = 0xB85C3A;
const ROOF_DARK = 0x8E4527;

export class Scene3D {
  constructor(canvas, hooks = {}) {
    this.canvas = canvas;
    this.hooks = hooks;
    this.THREE = THREE;
    this.ready = false;
    this.active = false;
    this.roofVisible = true;
    this.houseOuter = null;
    this.roofGroup = null;
    this.state = null;
    this.sun = { lat: 37.57, decl: 23.44, hour: 12, bearing: 180 };
    this._arc = null;
    this._raf = null;
    this._mats = [];
  }

  init() {
    if (this.ready) return true;
    const canvas = this.canvas;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer = renderer;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xEDF1F0);
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 300);
    this.camera.position.set(11.8, 9.6, 13.6);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.target.set(0, 1.6, 0);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.maxPolarAngle = Math.PI * 0.495;
    this.controls.minDistance = 4;
    this.controls.maxDistance = 48;
    this.controls.update();

    // 조명
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x9a947e, 1.0);
    this.scene.add(this.hemi);
    this.ambient = new THREE.AmbientLight(0xffffff, 0.25);
    this.scene.add(this.ambient);
    this.dirLight = new THREE.DirectionalLight(0xfff1d6, 2.3);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(2048, 2048);
    const sc = this.dirLight.shadow.camera;
    sc.left = -16; sc.right = 16; sc.top = 16; sc.bottom = -16; sc.near = 1; sc.far = 80;
    this.dirLight.shadow.bias = -0.0006;
    this.dirLight.shadow.normalBias = 0.02;
    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);

    // 대지(잔디) + 컴퍼스 링
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(34, 64),
      new THREE.MeshStandardMaterial({ color: 0xD9DECB, roughness: 1 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.13;
    ground.receiveShadow = true;
    this.scene.add(ground);

    const ring = new THREE.Mesh(
      new THREE.PlaneGeometry(21, 21),
      new THREE.MeshBasicMaterial({ map: this._compassTexture(), transparent: true, depthWrite: false })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.125;
    this.scene.add(ring);

    // 태양
    this.sunMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 24, 16),
      new THREE.MeshBasicMaterial({ color: 0xFFD25E })
    );
    this.scene.add(this.sunMesh);
    this.sunGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 24, 16),
      new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.25, depthWrite: false })
    );
    this.scene.add(this.sunGlow);

    this.houseOuter = new THREE.Group();
    this.scene.add(this.houseOuter);
    this.houseInner = new THREE.Group();
    this.houseOuter.add(this.houseInner);

    // 리사이즈
    this.resize();
    if (window.ResizeObserver) {
      this._ro = new ResizeObserver(() => this.resize());
      this._ro.observe(canvas.parentElement || canvas);
    } else {
      window.addEventListener('resize', () => this.resize());
    }

    this.ready = true;
    this._loop();
    return true;
  }

  _compassTexture() {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 1024;
    const x = c.getContext('2d');
    x.clearRect(0, 0, 1024, 1024);
    const cx = 512, cy = 512, R = 470;
    x.strokeStyle = 'rgba(47,72,88,0.55)';
    x.lineWidth = 6;
    x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2); x.stroke();
    x.lineWidth = 3;
    x.beginPath(); x.arc(cx, cy, R - 34, 0, Math.PI * 2); x.stroke();
    // 눈금 (북=위 = 캔버스 상단)
    for (let a = 0; a < 360; a += 10) {
      const rad = (a - 90) * Math.PI / 180;
      const long = a % 90 === 0 ? 46 : (a % 30 === 0 ? 28 : 14);
      x.lineWidth = a % 90 === 0 ? 8 : 3;
      x.strokeStyle = a % 90 === 0 ? 'rgba(47,72,88,0.8)' : 'rgba(47,72,88,0.4)';
      x.beginPath();
      x.moveTo(cx + Math.cos(rad) * (R - long), cy + Math.sin(rad) * (R - long));
      x.lineTo(cx + Math.cos(rad) * R, cy + Math.sin(rad) * R);
      x.stroke();
    }
    // 방위 글자: N 상단, E 우측, S 하단, W 좌측
    const labels = [['N', 0, '#C0633F'], ['E', 90, '#2F4858'], ['S', 180, '#2F4858'], ['W', 270, '#2F4858']];
    x.textAlign = 'center'; x.textBaseline = 'middle';
    for (const [t, a, col] of labels) {
      const rad = (a - 90) * Math.PI / 180;
      x.fillStyle = col;
      x.font = '800 104px "Noto Sans KR", sans-serif';
      x.fillText(t, cx + Math.cos(rad) * (R - 110), cy + Math.sin(rad) * (R - 110));
    }
    // 작은 한국어 방위
    x.font = '600 40px "Noto Sans KR", sans-serif';
    x.fillStyle = 'rgba(47,72,88,0.7)';
    const kr = [['북', 0], ['동', 90], ['남', 180], ['서', 270]];
    for (const [t, a] of kr) {
      const rad = (a - 90) * Math.PI / 180;
      x.fillText(t, cx + Math.cos(rad) * (R - 190), cy + Math.sin(rad) * (R - 190));
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  resize() {
    if (!this.renderer) return;
    const el = this.canvas.parentElement || this.canvas;
    const w = Math.max(1, el.clientWidth), h = Math.max(1, el.clientHeight);
    const cw = this.canvas.clientWidth || w, ch = this.canvas.clientHeight || h;
    this.renderer.setSize(cw, ch, false);
    this.camera.aspect = cw / ch;
    this.camera.updateProjectionMatrix();
  }

  setActive(v) {
    this.active = v;
    if (v) { this.resize(); }
  }

  _disposeGroup(g) {
    if (!g) return;
    g.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const ms = Array.isArray(o.material) ? o.material : [o.material];
        ms.forEach(m => { if (m.map) m.map.dispose && m.map.dispose(); m.dispose(); });
      }
    });
    while (g.children.length) g.remove(g.children[0]);
  }

  /* ---------- 평면 → 3D 하우스 빌드 ---------- */
  build(state) {
    this.state = state;
    if (!this.ready) return;
    this._disposeGroup(this.houseInner);
    this.roofGroup = null;

    const bld = state.building;
    const floors = Math.max(1, Math.min(2, bld.floors || 1));
    const floorH = bld.floorH || 2.4;
    const rooms = activeRooms(state);
    const openings = state.openings || [];
    const indoor = rooms.filter(r => !isOutdoor(r));
    const bb = boundsOf(indoor);
    const cx = (bb.x0 + bb.x1) / 2, cz = (bb.y0 + bb.y1) / 2;
    this.houseInner.position.set(-cx, 0, -cz);

    const mats = {
      ext: new THREE.MeshStandardMaterial({ color: WALL_EXT, roughness: 0.9 }),
      int: new THREE.MeshStandardMaterial({ color: WALL_INT, roughness: 0.9 }),
      found: new THREE.MeshStandardMaterial({ color: FOUND, roughness: 1 }),
      glass: new THREE.MeshStandardMaterial({ color: 0x7FB6D9, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.5 }),
      frame: new THREE.MeshStandardMaterial({ color: 0x4E6170, roughness: 0.6 }),
      door: new THREE.MeshStandardMaterial({ color: 0x9B6B45, roughness: 0.75 }),
      roof: new THREE.MeshStandardMaterial({ color: ROOF_COL, roughness: 0.85, side: THREE.DoubleSide }),
      roofDark: new THREE.MeshStandardMaterial({ color: ROOF_DARK, roughness: 0.85, side: THREE.DoubleSide }),
      floorMats: {}
    };
    for (const [k, t] of Object.entries(ROOM_TYPES)) {
      mats.floorMats[k] = new THREE.MeshStandardMaterial({ color: new THREE.Color(t.color).multiplyScalar(0.92), roughness: 0.95 });
    }

    const add = (geo, mat, x, y, z, parent) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = true; m.receiveShadow = true;
      (parent || this.houseInner).add(m);
      return m;
    };

    // 기초(플린스): 실내 최하층 바운딩 박스
    const f0 = rooms.filter(r => (r.floor || 0) === 0 && !isOutdoor(r));
    if (f0.length) {
      const b0 = boundsOf(f0);
      add(new THREE.BoxGeometry(b0.x1 - b0.x0 + 0.5, 0.14, b0.y1 - b0.y0 + 0.5), mats.found, (b0.x0 + b0.x1) / 2, -0.08, (b0.y0 + b0.y1) / 2);
    }

    // 층별 바닥 슬래브
    for (const room of rooms) {
      const f = room.floor || 0;
      const yTop = f * floorH;
      const outdoor = isOutdoor(room);
      const mat = outdoor ? (mats.floorMats[room.type] || mats.found) : (mats.floorMats[room.type] || mats.floorMats.bedroom);
      add(new THREE.BoxGeometry(room.w, outdoor ? 0.08 : (f === 0 ? 0.14 : 0.16), room.h), mat, room.x + room.w / 2, yTop - (outdoor ? 0.04 : (f === 0 ? 0.07 : 0.08)), room.y + room.h / 2);
    }

    // ---- 벽체 목록 구성 ----
    const walls = [];
    const pushWall = (room, dir, a, b, floor, kind, ops) => {
      walls.push({
        axis: (dir === 'N' || dir === 'S') ? 'x' : 'z',
        a, b, c: sideCoord(room, dir), floor, kind,
        t: kind === 'ext' ? 0.22 : 0.12,
        ops: ops || []
      });
    };
    const collectOps = (room, dir, lo, hi) => {
      const out = [];
      for (const op of openings) {
        if (op.room !== room.id || op.dir !== dir) continue;
        const [oa, ob] = openingInterval(room, op);
        const s = Math.max(oa, lo), e = Math.min(ob, hi);
        if (e - s > 0.15) out.push({ a: s, b: e, sill: op.sill || 0, height: op.height || 1.2, type: op.type });
      }
      return out;
    };
    const roomHandled = new Set();
    for (const room of rooms) {
      if (isOutdoor(room)) continue;
      const f = room.floor || 0;
      for (const dir of DIRS) {
        const ex = exteriorIntervals(room, dir, rooms);
        for (const [s, e] of ex) pushWall(room, dir, s, e, f, 'ext', collectOps(room, dir, s, e));
        for (const n of neighborsOnSide(room, dir, rooms)) {
          if (room.id > n.room.id) continue;
          const key = [room.id, n.room.id, dir, Math.round(n.a * 100), Math.round(n.b * 100)].join('|');
          if (roomHandled.has(key)) continue;
          roomHandled.add(key);
          const ops = [...collectOps(room, dir, n.a, n.b), ...collectOps(n.room, OPP[dir], n.a, n.b)];
          pushWall(room, dir, n.a, n.b, f, 'int', ops);
        }
      }
    }

    // ---- 벽 메시 생성(창·문 구멍 뚫기) ----
    for (const w of walls) {
      const y0 = w.floor * floorH;
      const H = floorH;
      const len = w.b - w.a;
      if (len < 0.03) continue;
      const mat = w.kind === 'ext' ? mats.ext : mats.int;
      const segs = [];
      const ops = [...w.ops].sort((p, q) => p.a - q.a);
      let cur = w.a;
      for (const op of ops) {
        const oa = Math.max(op.a, w.a + 0.02), ob = Math.min(op.b, w.b - 0.02);
        if (ob - oa < 0.1) continue;
        if (oa - cur > 0.03) segs.push({ a: cur, b: oa, y0: 0, h: H });
        const sill = Math.max(0, Math.min(H - 0.2, op.sill));
        const hh = Math.max(0.2, Math.min(H - sill - 0.05, op.height));
        if (sill > 0.03) segs.push({ a: oa, b: ob, y0: 0, h: sill });
        if (sill + hh < H - 0.03) segs.push({ a: oa, b: ob, y0: sill + hh, h: H - sill - hh });
        // 창/문 요소
        if (op.type === 'window') {
          this._addWindow(w, oa, ob, sill, hh, y0, mats);
        } else {
          this._addDoor(w, oa, ob, sill, hh, y0, mats);
        }
        cur = Math.max(cur, ob);
      }
      if (w.b - cur > 0.03) segs.push({ a: cur, b: w.b, y0: 0, h: H });
      for (const s of segs) {
        const l = s.b - s.a;
        if (l < 0.02 || s.h < 0.02) continue;
        if (w.axis === 'x') add(new THREE.BoxGeometry(l, s.h, w.t), mat, (s.a + s.b) / 2, y0 + s.y0 + s.h / 2, w.c);
        else add(new THREE.BoxGeometry(w.t, s.h, l), mat, w.c, y0 + s.y0 + s.h / 2, (s.a + s.b) / 2);
      }
    }

    // ---- 지붕 ----
    const roofGroup = new THREE.Group();
    this.roofGroup = roofGroup;
    roofGroup.visible = this.roofVisible;
    this.houseInner.add(roofGroup);
    this._buildRoof(state, floors, floorH, mats, roofGroup);

    // 방위 회전: 건물 정면(평면 하단, +z)이 실제 방위 bearing을 향하도록
    const bearing = ((bld.bearing % 360) + 360) % 360;
    this.houseOuter.rotation.y = (180 - bearing) * Math.PI / 180;
    this.roofVisible = this.roofGroup.visible;

    // 건물 크기(스팬)가 바뀌면 카메라 거리를 자동 조정
    const span = Math.max(bb.x1 - bb.x0, bb.y1 - bb.y0);
    if (Math.abs((this._span || 0) - span) > 0.05 || this._floors !== floors) {
      this._span = span; this._floors = floors;
      this.resetView();
    }
  }

  _addWindow(w, a, b, sill, hh, y0, mats) {
    const len = b - a, mid = (a + b) / 2, cy = y0 + sill + hh / 2;
    const glassGeo = w.axis === 'x' ? new THREE.BoxGeometry(len, hh, 0.05) : new THREE.BoxGeometry(0.05, hh, len);
    const m = new THREE.Mesh(glassGeo, mats.glass);
    if (w.axis === 'x') m.position.set(mid, cy, w.c); else m.position.set(w.c, cy, mid);
    this.houseInner.add(m);
    // 프레임(상하)
    const fT = 0.09;
    if (w.axis === 'x') {
      const fr1 = new THREE.Mesh(new THREE.BoxGeometry(len + 0.12, fT, 0.3), mats.frame); fr1.position.set(mid, y0 + sill, w.c); fr1.castShadow = true; this.houseInner.add(fr1);
      const fr2 = new THREE.Mesh(new THREE.BoxGeometry(len + 0.12, fT, 0.3), mats.frame); fr2.position.set(mid, y0 + sill + hh, w.c); fr2.castShadow = true; this.houseInner.add(fr2);
      const mm = new THREE.Mesh(new THREE.BoxGeometry(0.06, hh, 0.12), mats.frame); mm.position.set(mid, cy, w.c); this.houseInner.add(mm);
    } else {
      const fr1 = new THREE.Mesh(new THREE.BoxGeometry(0.3, fT, len + 0.12), mats.frame); fr1.position.set(w.c, y0 + sill, mid); fr1.castShadow = true; this.houseInner.add(fr1);
      const fr2 = new THREE.Mesh(new THREE.BoxGeometry(0.3, fT, len + 0.12), mats.frame); fr2.position.set(w.c, y0 + sill + hh, mid); fr2.castShadow = true; this.houseInner.add(fr2);
      const mm = new THREE.Mesh(new THREE.BoxGeometry(0.12, hh, 0.06), mats.frame); mm.position.set(w.c, cy, mid); this.houseInner.add(mm);
    }
  }

  _addDoor(w, a, b, sill, hh, y0, mats) {
    const len = b - a, mid = (a + b) / 2, cy = y0 + sill + hh / 2;
    const geo = w.axis === 'x' ? new THREE.BoxGeometry(len, hh, 0.07) : new THREE.BoxGeometry(0.07, hh, len);
    const m = new THREE.Mesh(geo, mats.door);
    if (w.axis === 'x') m.position.set(mid, cy, w.c); else m.position.set(w.c, cy, mid);
    m.castShadow = true;
    this.houseInner.add(m);
  }

  _buildRoof(state, floors, floorH, mats, roofGroup) {
    const E = floors * floorH;
    const type = state.building.roof || 'gable';
    const blocks = roofBlocks(state);
    const o = 0.42; // 처마 내밀기
    const quad = (p1, p2, p3, p4, mat, grp) => {
      const g = new THREE.BufferGeometry();
      const v = new Float32Array([...p1, ...p2, ...p3, ...p1, ...p3, ...p4]);
      g.setAttribute('position', new THREE.BufferAttribute(v, 3));
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, mat);
      m.castShadow = true; m.receiveShadow = true;
      grp.add(m);
      return m;
    };
    const tri = (p1, p2, p3, mat, grp) => {
      const g = new THREE.BufferGeometry();
      const v = new Float32Array([...p1, ...p2, ...p3]);
      g.setAttribute('position', new THREE.BufferAttribute(v, 3));
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, mat);
      m.castShadow = true; m.receiveShadow = true;
      grp.add(m);
      return m;
    };
    for (const b of blocks) {
      const x0 = b.x0 - o, x1 = b.x1 + o, z0 = b.z0 - o, z1 = b.z1 + o;
      const w = x1 - x0, d = z1 - z0;
      const short = Math.min(b.w, b.d);
      if (type === 'flat') {
        const slab = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.3, 0.24, b.d + 0.3), mats.frame);
        slab.position.set((b.x0 + b.x1) / 2, E + 0.12, (b.z0 + b.z1) / 2);
        slab.castShadow = true; slab.receiveShadow = true; roofGroup.add(slab);
        const pH = 0.42, pT = 0.14;
        const pm = (w2, d2, x, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w2, pH, d2), mats.ext); m.position.set(x, E + 0.24 + pH / 2, z); m.castShadow = true; roofGroup.add(m); };
        pm(b.w + 0.3, pT, (b.x0 + b.x1) / 2, b.z0 + 0.07);
        pm(b.w + 0.3, pT, (b.x0 + b.x1) / 2, b.z1 - 0.07);
        pm(pT, b.d + 0.3, b.x0 + 0.07, (b.z0 + b.z1) / 2);
        pm(pT, b.d + 0.3, b.x1 - 0.07, (b.z0 + b.z1) / 2);
        continue;
      }
      const rt = ROOF_TYPES[type] || ROOF_TYPES.gable;
      if (type === 'shed') {
        const rise = rt.pitch * d;
        quad([x0, E + rise, z0], [x1, E + rise, z0], [x1, E, z1], [x0, E, z1], mats.roof, roofGroup);
        tri([b.x0, E, b.z0], [b.x1, E, b.z0], [b.x0, E + rt.pitch * b.d, b.z0], mats.ext, roofGroup);
        tri([b.x0, E, b.z1], [b.x0, E + rt.pitch * b.d, b.z1], [b.x1, E, b.z1], mats.ext, roofGroup);
        continue;
      }
      if (type === 'hip') {
        const rise = rt.pitch * (short / 2);
        if (b.ridgeAxis === 'x') {
          const zc = (b.z0 + b.z1) / 2;
          const half = short / 2;
          const r0 = Math.max(b.x0, Math.min(b.x1 - 0.01, b.x0 + half - o)), r1 = Math.min(b.x1, Math.max(b.x0 + 0.01, b.x1 - half + o));
          // 남/북 경사면 (사다리꼴)
          quad([x0, E, z1], [x1, E, z1], [r1, E + rise, zc], [r0, E + rise, zc], mats.roof, roofGroup);
          quad([x1, E, z0], [x0, E, z0], [r0, E + rise, zc], [r1, E + rise, zc], mats.roof, roofGroup);
          // 동/서 삼각면
          tri([x1, E, z0], [x1, E, z1], [r1, E + rise, zc], mats.roof, roofGroup);
          tri([x0, E, z1], [x0, E, z0], [r0, E + rise, zc], mats.roof, roofGroup);
        } else {
          const xc = (b.x0 + b.x1) / 2;
          const half = short / 2;
          const r0 = Math.max(b.z0, Math.min(b.z1 - 0.01, b.z0 + half - o)), r1 = Math.min(b.z1, Math.max(b.z0 + 0.01, b.z1 - half + o));
          quad([x1, E, z0], [x1, E, z1], [xc, E + rise, r1], [xc, E + rise, r0], mats.roof, roofGroup);
          quad([x0, E, z1], [x0, E, z0], [xc, E + rise, r0], [xc, E + rise, r1], mats.roof, roofGroup);
          tri([x0, E, z0], [x1, E, z0], [xc, E + rise, r0], mats.roof, roofGroup);
          tri([x1, E, z1], [x0, E, z1], [xc, E + rise, r1], mats.roof, roofGroup);
        }
        continue;
      }
      // gable
      const rise = rt.pitch * (short / 2);
      if (b.ridgeAxis === 'x') {
        const zc = (b.z0 + b.z1) / 2;
        const yr = E + rise;
        quad([x0, E, z1], [x1, E, z1], [x1, yr, zc], [x0, yr, zc], mats.roof, roofGroup);
        quad([x1, E, z0], [x0, E, z0], [x0, yr, zc], [x1, yr, zc], mats.roof, roofGroup);
        // 박공 삼각 벽
        tri([b.x1, E, b.z1], [b.x1, E, b.z0], [b.x1, yr, zc], mats.ext, roofGroup);
        tri([b.x0, E, b.z0], [b.x0, E, b.z1], [b.x0, yr, zc], mats.ext, roofGroup);
      } else {
        const xc = (b.x0 + b.x1) / 2;
        const yr = E + rise;
        quad([x1, E, z1], [x1, E, z0], [xc, yr, z0], [xc, yr, z1], mats.roof, roofGroup);
        quad([x0, E, z0], [x0, E, z1], [xc, yr, z1], [xc, yr, z0], mats.roof, roofGroup);
        tri([b.x0, E, b.z0], [b.x1, E, b.z0], [xc, yr, b.z0], mats.ext, roofGroup);
        tri([b.x1, E, b.z1], [b.x0, E, b.z1], [xc, yr, b.z1], mats.ext, roofGroup);
      }
    }
  }

  setRoofVisible(v) {
    this.roofVisible = !!v;
    if (this.roofGroup) this.roofGroup.visible = this.roofVisible;
  }

  /* ---------- 태양 위치 갱신 ---------- */
  setSun({ lat, decl, hour, bearing }) {
    Object.assign(this.sun, { lat, decl, hour, bearing });
    if (!this.ready) return null;
    const { alt, az } = solarPosition(lat, decl, hour);
    const altR = alt * Math.PI / 180, azR = az * Math.PI / 180;
    const dir = new THREE.Vector3(Math.sin(azR) * Math.cos(altR), Math.sin(altR), -Math.cos(azR) * Math.cos(altR));
    const dist = 34;
    this.dirLight.position.copy(dir).multiplyScalar(dist);
    this.dirLight.target.position.set(0, 0, 0);
    this.sunMesh.position.copy(dir).multiplyScalar(dist * 0.72);
    this.sunGlow.position.copy(this.sunMesh.position);
    const day = alt > 0.5;
    this.sunMesh.visible = day;
    this.sunGlow.visible = day;
    this.dirLight.intensity = day ? (1.3 + 1.6 * Math.max(0.15, Math.sin(Math.max(0, altR)))) : 0.08;
    this.dirLight.color.setHex(alt < 12 ? 0xffb46b : 0xfff3da);
    this.hemi.intensity = day ? 0.95 : 0.45;
    this.ambient.intensity = day ? 0.22 : 0.1;
    this.scene.background.setHex(day ? 0xEAF0F0 : 0xD9DEE3);
    if (this.houseOuter) this.houseOuter.rotation.y = (180 - bearing) * Math.PI / 180;

    // 태양 궤적 호
    if (this._arc) { this.scene.remove(this._arc); this._arc.geometry.dispose(); this._arc.material.dispose(); this._arc = null; }
    const pts = [];
    for (let h = 4.5; h <= 19.5; h += 0.4) {
      const p = solarPosition(lat, decl, h);
      if (p.alt < 0) continue;
      const ar = p.alt * Math.PI / 180, azr = p.az * Math.PI / 180;
      pts.push(new THREE.Vector3(Math.sin(azr) * Math.cos(ar), Math.sin(ar), -Math.cos(azr) * Math.cos(ar)).multiplyScalar(dist * 0.72));
    }
    if (pts.length > 1) {
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      this._arc = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xE0A030, transparent: true, opacity: 0.55 }));
      this.scene.add(this._arc);
    }
    return { alt, az, day };
  }

  resetView() {
    if (!this.ready) return;
    const span = this._span || 9;
    const floors = this._floors || 1;
    const dist = Math.max(14, Math.min(42, span * 2.05 + floors * 1.6));
    const dir = new THREE.Vector3(0.56, 0.44, 0.70).normalize();
    this.camera.position.copy(dir.multiplyScalar(dist));
    const ty = 1.4 + (floors - 1) * 1.1;
    this.controls.target.set(0, ty, 0);
    this.controls.update();
  }

  _loop() {
    const tick = () => {
      this._raf = requestAnimationFrame(tick);
      if (!this.ready) return;
      if (this.active) {
        this.controls.update();
        this.renderer.render(this.scene, this.camera);
      }
    };
    tick();
  }

  snapshot() {
    if (!this.ready) return null;
    this.renderer.render(this.scene, this.camera);
    return { calls: this.renderer.info.render.calls, triangles: this.renderer.info.render.triangles };
  }
}
