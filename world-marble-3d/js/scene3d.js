/* 월드마블 3D — Three.js 테이블탑 씬
   엔진(WM.engine)과는 ui.js를 통해 연결되며, 여기서는 3D 오브젝트·연출만 담당한다. */
import * as THREE from './vendor/three.module.min.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';

const WM = window.WM;
const T = WM.TILES;
const D = WM;

const FONT_KR = '"Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
const FONT_SERIF = '"Noto Serif KR","Noto Serif CJK KR",Georgia,"Times New Roman",serif';
const FONT_EMOJI = '"Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif';

const TILE_H = 0.18;
const TOKEN_Y = 0.19;
const DIE_Y = 0.28;
const DIE_SIZE = 0.5;
const BOARD_HALF = 5.5; // 타일 11칸(1단위) 중심 ±5, 가장자리 ±5.5

/* ---------- 좌표 ---------- */
function tileXZ(i) {
  if (i <= 10) return { x: 5 - i, z: 5 };
  if (i <= 20) return { x: -5, z: 5 - (i - 10) };
  if (i <= 30) return { x: -5 + (i - 20), z: -5 };
  return { x: 5, z: -5 + (i - 30) };
}
function tileRotY(i) {
  if (i <= 10) return 0;
  if (i < 20) return -Math.PI / 2;
  if (i <= 30) return Math.PI;
  return Math.PI / 2;
}
/* 타일 중심 → 보드 중심 방향(안쪽)과 접선 방향 */
function tileFrame(i) {
  const p = tileXZ(i);
  const len = Math.hypot(p.x, p.z) || 1;
  const inx = -p.x / len, inz = -p.z / len;
  return { p, inx, inz, tx: -inz, tz: inx };
}

const TOKEN_OFFS = [
  { x: -0.27, z: -0.27 }, { x: 0.27, z: -0.27 },
  { x: -0.27, z: 0.27 }, { x: 0.27, z: 0.27 }
];

/* ---------- 상태 ---------- */
let renderer = null, scene = null, camera = null, controls = null;
let canvasEl = null;
let active = false;
let state = null;
let viewName = 'overview';
let userAdjusted = false;
let viewTween = null;
let bandInfo = null;
let lastNow = 0, clockNow = 0;
let raycaster = null;
const ndc = new THREE.Vector2();

let tileGroups = [], pickMeshes = [], frameMeshes = [], highlightGroups = [];
let ownerFrameTex = {};
let globeGroup = null, globeMesh = null, ringGroup = null, ringA = null, ringB = null, starRing = null;
let dice = [], diceShown = [1, 1];
let tokenObjs = [], currentRing = null;
let buildings = {}; // idx -> {level, owner, group, baseY, spawnId}
let fadingGroups = [];
let tileBurst;
let floorTex;
let textures = {};
const animatingPids = new Set();
const anims = [];
const popAnims = [];
const squashAnims = [];
let currentPid = -1;
let hoverIdx = -1;

/* ============================================================
   캔버스 텍스처 도우미
   ============================================================ */
function mkCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}
function toTexture(canvas, opt) {
  opt = opt || {};
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (renderer) tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  if (opt.repeat) { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(opt.repeat[0], opt.repeat[1]); }
  tex.needsUpdate = true;
  return tex;
}
function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function fitText(ctx, text, maxW, baseSize, weight, family) {
  let size = baseSize;
  while (size > 10) {
    ctx.font = `${weight || 900} ${size}px ${family || FONT_KR}`;
    if (ctx.measureText(text).width <= maxW) break;
    size -= 2;
  }
  return size;
}

/* ---------- 타일 텍스처 ---------- */
function drawTileTexture(t) {
  const S = 320;
  const c = mkCanvas(S, S);
  const x = c.getContext('2d');
  // 바탕(아이보리/크림)
  const bg = x.createLinearGradient(0, 0, 0, S);
  bg.addColorStop(0, '#fffaf0');
  bg.addColorStop(0.55, '#f8eed6');
  bg.addColorStop(1, '#efe0c0');
  x.fillStyle = bg;
  x.fillRect(0, 0, S, S);
  // 은은한 사선 광택
  const gl = x.createLinearGradient(0, 0, S, S);
  gl.addColorStop(0, 'rgba(255,255,255,.55)');
  gl.addColorStop(0.4, 'rgba(255,255,255,0)');
  gl.addColorStop(1, 'rgba(120,85,30,.10)');
  x.fillStyle = gl; x.fillRect(0, 0, S, S);

  const border = (col, lw) => {
    x.lineWidth = lw; x.strokeStyle = col;
    rr(x, lw / 2 + 2, lw / 2 + 2, S - lw - 4, S - lw - 4, 20); x.stroke();
  };

  function flagBadge(cx, cy, r, flag) {
    x.save();
    x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2);
    x.fillStyle = '#fffdf7'; x.fill();
    x.lineWidth = 4; x.strokeStyle = 'rgba(255,255,255,.85)'; x.stroke();
    x.font = `${Math.round(r * 1.28)}px ${FONT_EMOJI}`;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(flag || '🌍', cx, cy + 2);
    x.restore();
  }
  function nameLines(lines, cy, maxW, base) {
    x.fillStyle = '#2c2117';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    const arr = (lines && lines.length) ? lines : [''];
    if (arr.length === 1) {
      const sz = fitText(x, arr[0], maxW, base * 1.22, 900, FONT_SERIF);
      x.font = `900 ${sz}px ${FONT_SERIF}`;
      x.fillText(arr[0], S / 2, cy);
    } else {
      const sz = fitText(x, arr[0].length >= arr[1].length ? arr[0] : arr[1], maxW, base, 900, FONT_SERIF);
      x.font = `900 ${sz}px ${FONT_SERIF}`;
      const lh = Math.round(sz * 1.06);
      x.fillText(arr[0], S / 2, cy - lh / 2 + 2);
      x.fillText(arr[1], S / 2, cy + lh / 2 + 2);
    }
  }

  if (t.type === 'city') {
    const g = D.GROUPS[t.group];
    const bandH = 76;
    const grd = x.createLinearGradient(0, 0, 0, bandH);
    grd.addColorStop(0, g.color);
    grd.addColorStop(1, shade(g.color, -26));
    x.fillStyle = grd;
    x.fillRect(0, 0, S, bandH);
    x.fillStyle = 'rgba(255,255,255,.28)';
    x.fillRect(0, 0, S, 10);
    x.fillStyle = '#c9a24a';
    x.fillRect(0, bandH - 5, S, 5);
    flagBadge(S / 2, bandH / 2 - 2, 30, t.flag);
    // 이름
    nameLines(t.lines, 172, S - 46, 70);
    // 가격 알약
    x.fillStyle = '#1f5a40';
    rr(x, 66, 244, S - 132, 54, 27); x.fill();
    x.strokeStyle = '#d9b25e'; x.lineWidth = 4;
    rr(x, 66, 244, S - 132, 54, 27); x.stroke();
    x.fillStyle = '#fff8e6';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `900 36px ${FONT_KR}`;
    x.fillText(`${t.price}만`, S / 2, 272);
    border('#c9ad75', 7);
  } else if (t.type === 'attraction') {
    const bandH = 72;
    const grd = x.createLinearGradient(0, 0, 0, bandH);
    grd.addColorStop(0, '#e3bd5e');
    grd.addColorStop(1, '#b78827');
    x.fillStyle = grd; x.fillRect(0, 0, S, bandH);
    // 별 장식
    x.fillStyle = 'rgba(255,255,255,.35)';
    for (let k = 0; k < 7; k++) { x.beginPath(); x.arc(24 + k * 46, (k % 2) ? 20 : 54, 4, 0, Math.PI * 2); x.fill(); }
    x.fillStyle = '#8a6416'; x.fillRect(0, bandH - 5, S, 5);
    flagBadge(S / 2, bandH / 2 - 1, 28, t.flag);
    nameLines(t.lines, 172, S - 46, 68);
    x.fillStyle = '#7c4b12';
    rr(x, 70, 244, S - 140, 54, 27); x.fill();
    x.strokeStyle = '#f4d47c'; x.lineWidth = 4;
    rr(x, 70, 244, S - 140, 54, 27); x.stroke();
    x.fillStyle = '#fff3d0';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `900 36px ${FONT_KR}`;
    x.fillText(`★ ${t.toll}만`, S / 2, 272);
    border('#c9a24a', 7);
  } else if (t.type === 'key') {
    const grd = x.createLinearGradient(0, 0, S, S);
    grd.addColorStop(0, '#fff8e3'); grd.addColorStop(0.5, '#f9e7ae'); grd.addColorStop(1, '#eccb77');
    x.fillStyle = grd; x.fillRect(0, 0, S, S);
    // 반짝 점 패턴
    x.fillStyle = 'rgba(255,255,255,.55)';
    for (let k = 0; k < 26; k++) {
      const px = (k * 73 + 17) % S, py = (k * 131 + 29) % S;
      x.beginPath(); x.arc(px, py, 1.8 + (k % 3), 0, Math.PI * 2); x.fill();
    }
    x.font = `128px ${FONT_EMOJI}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('🔑', S / 2, 116);
    nameLines(t.lines, 232, S - 60, 60);
    x.fillStyle = '#8a6416'; x.font = `800 30px ${FONT_KR}`;
    x.fillText('GOLDEN KEY', S / 2, 292);
    border('#c99b35', 9);
  } else if (t.type === 'welfarePay') {
    const grd = x.createLinearGradient(0, 0, 0, S);
    grd.addColorStop(0, '#f2faf5'); grd.addColorStop(1, '#d8efe2');
    x.fillStyle = grd; x.fillRect(0, 0, S, S);
    x.fillStyle = '#2f8a63'; x.fillRect(0, 0, S, 14);
    x.font = `112px ${FONT_EMOJI}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('🤲', S / 2, 108);
    nameLines(['복지', '접수'], 198, S - 90, 54);
    x.fillStyle = '#b0422c'; x.font = `900 34px ${FONT_KR}`;
    x.fillText('+10만', S / 2, 280);
    border('#7fb89b', 7);
  } else if (t.type === 'welfareCollect') {
    const grd = x.createLinearGradient(0, 0, 0, S);
    grd.addColorStop(0, '#fdf7e6'); grd.addColorStop(1, '#f3e3b9');
    x.fillStyle = grd; x.fillRect(0, 0, S, S);
    x.fillStyle = '#c9972f'; x.fillRect(0, 0, S, 14);
    x.font = `112px ${FONT_EMOJI}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('🎁', S / 2, 108);
    nameLines(['복지금', '수령'], 198, S - 80, 54);
    x.fillStyle = '#1f5a40'; x.font = `900 32px ${FONT_KR}`;
    x.fillText('전액 수령', S / 2, 280);
    border('#c9a24a', 7);
  } else if (t.type === 'start') {
    const grd = x.createLinearGradient(0, 0, S, S);
    grd.addColorStop(0, '#1f6a4a'); grd.addColorStop(1, '#0f3a28');
    x.fillStyle = grd; x.fillRect(0, 0, S, S);
    x.strokeStyle = 'rgba(244,212,124,.5)'; x.lineWidth = 8;
    rr(x, 18, 18, S - 36, S - 36, 26); x.stroke();
    x.font = `108px ${FONT_EMOJI}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('🚩', S / 2, 108);
    x.fillStyle = '#f4d47c'; x.font = `900 62px ${FONT_SERIF}`;
    x.fillText('출발', S / 2, 206);
    x.fillStyle = '#fff3d0'; x.font = `800 32px ${FONT_KR}`;
    x.fillText('월급 20만', S / 2, 268);
  } else if (t.type === 'island') {
    const grd = x.createLinearGradient(0, 0, 0, S);
    grd.addColorStop(0, '#d9eef9'); grd.addColorStop(0.65, '#a9d2e6'); grd.addColorStop(1, '#e9d8a8');
    x.fillStyle = grd; x.fillRect(0, 0, S, S);
    x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 5;
    for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(0, 232 + k * 20); x.bezierCurveTo(80, 218 + k * 20, 240, 246 + k * 20, S, 228 + k * 20); x.stroke(); }
    x.font = `112px ${FONT_EMOJI}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('🏝️', S / 2, 100);
    x.fillStyle = '#1e4f80'; x.font = `900 60px ${FONT_SERIF}`;
    x.fillText('무인도', S / 2, 196);
    x.fillStyle = '#3f6a8c'; x.font = `800 30px ${FONT_KR}`;
    x.fillText('3턴 대기', S / 2, 258);
    x.fillStyle = '#1e4f80'; x.font = `800 26px ${FONT_KR}`;
    x.fillText('보석금 20만', S / 2, 294);
    border('#7aa7c2', 7);
  } else if (t.type === 'space') {
    const grd = x.createLinearGradient(0, 0, S, S);
    grd.addColorStop(0, '#1d1548'); grd.addColorStop(0.55, '#35246e'); grd.addColorStop(1, '#1a1240');
    x.fillStyle = grd; x.fillRect(0, 0, S, S);
    x.fillStyle = 'rgba(255,236,170,.85)';
    for (let k = 0; k < 30; k++) { const px = (k * 97 + 11) % S, py = (k * 57 + 41) % S; x.beginPath(); x.arc(px, py, 1.2 + (k % 3) * 0.9, 0, Math.PI * 2); x.fill(); }
    x.font = `108px ${FONT_EMOJI}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('🪐', S / 2, 104);
    x.fillStyle = '#f4d47c'; x.font = `900 58px ${FONT_SERIF}`;
    x.fillText('우주', S / 2, 188);
    x.fillText('여행', S / 2, 244);
    x.fillStyle = '#d8c8ff'; x.font = `800 27px ${FONT_KR}`;
    x.fillText('원하는 칸으로', S / 2, 292);
    border('#c9a24a', 8);
  } else {
    x.fillStyle = '#f4e8cf'; x.fillRect(0, 0, S, S);
    x.font = `100px ${FONT_EMOJI}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(t.icon || '✨', S / 2, 140);
    nameLines(t.lines || [t.name], 230, S - 60, 50);
    border('#c9ad75', 7);
  }
  return toTexture(c);
}

function shade(hex, amt) {
  const n = parseInt(hex.replace('#', ''), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  r = Math.max(0, Math.min(255, r + amt));
  g = Math.max(0, Math.min(255, g + amt));
  b = Math.max(0, Math.min(255, b + amt));
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

/* ---------- 소유자 테두리 텍스처 ---------- */
function drawOwnerFrame(color) {
  const S = 256;
  const c = mkCanvas(S, S);
  const x = c.getContext('2d');
  x.clearRect(0, 0, S, S);
  x.lineWidth = 22;
  x.strokeStyle = color;
  rr(x, 15, 15, S - 30, S - 30, 20); x.stroke();
  x.lineWidth = 6;
  x.strokeStyle = 'rgba(255,255,255,.75)';
  rr(x, 15, 15, S - 30, S - 30, 20); x.stroke();
  // 모서리 장식
  x.fillStyle = '#fff6d8';
  const pts = [[28, 28], [S - 28, 28], [28, S - 28], [S - 28, S - 28]];
  pts.forEach(([px, py]) => { x.beginPath(); x.arc(px, py, 7, 0, Math.PI * 2); x.fill(); });
  return toTexture(c);
}

/* ---------- 나무 · 펠트 · 지구본 · 바닥 텍스처 ---------- */
function makeWoodTexture() {
  const S = 256;
  const c = mkCanvas(S, S);
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, S, S);
  g.addColorStop(0, '#5a3a20'); g.addColorStop(0.5, '#6d4828'); g.addColorStop(1, '#4e3019');
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 46; i++) {
    x.strokeStyle = `rgba(${i % 2 ? '30,16,6' : '130,92,52'},${0.08 + (i % 5) * 0.025})`;
    x.lineWidth = 1 + (i % 3);
    x.beginPath();
    const y0 = (i * 53) % S;
    x.moveTo(0, y0);
    for (let px = 0; px <= S; px += 16) {
      x.lineTo(px, y0 + Math.sin((px + i * 22) / 34) * 5 + Math.sin((px + i * 9) / 11) * 1.5);
    }
    x.stroke();
  }
  return toTexture(c, { repeat: [2, 2] });
}
function makeFeltTexture() {
  const S = 256;
  const c = mkCanvas(S, S);
  const x = c.getContext('2d');
  const g = x.createRadialGradient(S / 2, S / 2, 30, S / 2, S / 2, S * 0.72);
  g.addColorStop(0, '#176047'); g.addColorStop(0.65, '#0f4a34'); g.addColorStop(1, '#0a3525');
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  // 펠트 섬유 노이즈
  for (let i = 0; i < 5200; i++) {
    const px = Math.random() * S, py = Math.random() * S;
    x.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.05)';
    x.fillRect(px, py, 1.4, 1.4);
  }
  return toTexture(c);
}
function makeFloorTexture() {
  const S = 256;
  const c = mkCanvas(S, S);
  const x = c.getContext('2d');
  const g = x.createRadialGradient(S / 2, S / 2, 8, S / 2, S / 2, S * 0.62);
  g.addColorStop(0, '#3c2a18');
  g.addColorStop(0.45, '#241810');
  g.addColorStop(1, '#0b0704');
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  return toTexture(c);
}
function makeEarthTexture() {
  const W = 512, H = 256;
  const c = mkCanvas(W, H);
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#16426f'); g.addColorStop(0.5, '#2377b8'); g.addColorStop(1, '#123c66');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  // 대륙 블롭
  const land = (cx, cy, rx, ry, col) => {
    x.fillStyle = col;
    x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); x.fill();
  };
  const G1 = '#3f9a56', G2 = '#63b96c', G3 = '#2f8550', SAND = '#d2b273';
  // 북아메리카
  land(92, 78, 42, 26, G1); land(128, 104, 26, 22, G2); land(70, 96, 16, 12, G3);
  // 남아메리카
  land(168, 152, 18, 26, G2); land(176, 190, 12, 22, G1); land(165, 170, 10, 14, SAND);
  // 그린란드
  land(212, 42, 22, 16, '#e8f2f6');
  // 유럽
  land(262, 72, 22, 12, G1); land(278, 86, 14, 10, G2);
  // 아프리카
  land(272, 126, 26, 20, SAND); land(282, 158, 20, 26, G1); land(268, 144, 14, 16, G2);
  // 아시아
  land(340, 70, 46, 24, G1); land(378, 92, 26, 16, G2); land(326, 96, 16, 14, SAND);
  land(398, 78, 16, 14, G3); land(350, 104, 14, 10, G1);
  // 동남아 섬들
  land(380, 126, 12, 7, G2); land(400, 136, 10, 6, G3);
  // 호주
  land(432, 170, 24, 14, SAND); land(442, 178, 16, 10, G1);
  // 남극
  x.fillStyle = '#eef5f7'; x.fillRect(0, H - 16, W, 16); x.fillRect(0, 0, W, 8);
  // 반투명 구름
  x.fillStyle = 'rgba(255,255,255,.16)';
  for (let i = 0; i < 14; i++) {
    const cx = (i * 131 + 40) % W, cy = 40 + (i * 67) % (H - 90);
    x.beginPath(); x.ellipse(cx, cy, 26, 9, 0.2, 0, Math.PI * 2); x.fill();
  }
  return toTexture(c);
}
function makeWordmarkTexture() {
  const W = 512, H = 128;
  const c = mkCanvas(W, H);
  const x = c.getContext('2d');
  x.clearRect(0, 0, W, H);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = 'rgba(0,0,0,.35)';
  x.font = `900 54px ${FONT_SERIF}`;
  x.fillText('WORLD MARBLE 3D', W / 2 + 2, 42 + 2);
  x.fillStyle = '#e3bd63';
  x.fillText('WORLD MARBLE 3D', W / 2, 42);
  x.fillStyle = 'rgba(244,212,124,.82)';
  x.font = `800 30px ${FONT_KR}`;
  x.fillText('— 월드마블 3D —', W / 2, 96);
  return toTexture(c);
}
function makeWindowTexture() {
  const W = 128, H = 128;
  const c = mkCanvas(W, H);
  const x = c.getContext('2d');
  x.fillStyle = '#2b3a46'; x.fillRect(0, 0, W, H);
  for (let ry = 0; ry < 4; ry++) for (let cx = 0; cx < 3; cx++) {
    const lit = ((ry * 3 + cx) % 5) !== 0;
    x.fillStyle = lit ? '#ffd47a' : '#4b6072';
    x.fillRect(16 + cx * 34, 14 + ry * 27, 20, 16);
  }
  return toTexture(c);
}

/* ============================================================
   씬 구축
   ============================================================ */
function buildLights() {
  const hemi = new THREE.HemisphereLight(0xfff3dc, 0x2a1a0c, 1.05);
  scene.add(hemi);
  const dir = new THREE.DirectionalLight(0xffe2b2, 2.7);
  dir.position.set(7.5, 15, 8.5);
  dir.castShadow = true;
  dir.shadow.mapSize.set(1024, 1024);
  dir.shadow.camera.left = -8.5; dir.shadow.camera.right = 8.5;
  dir.shadow.camera.top = 8.5; dir.shadow.camera.bottom = -8.5;
  dir.shadow.camera.near = 1; dir.shadow.camera.far = 40;
  dir.shadow.bias = -0.0006;
  dir.shadow.normalBias = 0.02;
  dir.shadow.radius = 3;
  scene.add(dir);
  scene.add(dir.target);
  const fill = new THREE.DirectionalLight(0xcfe4ff, 0.55);
  fill.position.set(-9, 7, -8);
  scene.add(fill);
  const warm = new THREE.PointLight(0xffc46b, 14, 6.5, 2);
  warm.position.set(0, 2.6, 0);
  scene.add(warm);
}

function buildFloor() {
  floorTex = makeFloorTexture();
  const geo = new THREE.PlaneGeometry(80, 80);
  const mat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.96, metalness: 0 });
  const m = new THREE.Mesh(geo, mat);
  m.rotation.x = -Math.PI / 2;
  m.position.y = -0.42;
  m.receiveShadow = true;
  scene.add(m);

  // 보드 그림자 받침 (아래 원형 어두운 그림자)
  const sh = new THREE.Mesh(new THREE.CircleGeometry(9.4, 64), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = -0.40;
  scene.add(sh);
}

function buildBoard() {
  const woodTex = makeWoodTexture();
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.52, metalness: 0.1 });
  const woodDark = new THREE.MeshStandardMaterial({ color: 0x3d2614, roughness: 0.6, metalness: 0.08 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd9b25e, roughness: 0.28, metalness: 0.92 });
  const ivoryMat = new THREE.MeshStandardMaterial({ color: 0xe6d7b6, roughness: 0.55, metalness: 0.02 });

  // 받침 슬래브 (상단 y=0)
  const slab = new THREE.Mesh(new THREE.BoxGeometry(13.0, 0.42, 13.0), woodDark);
  slab.position.y = -0.21; slab.castShadow = true; slab.receiveShadow = true;
  scene.add(slab);

  // 월넛 외곽 프레임
  const railH = 0.34, railW = 0.95;
  const railTopBot = new THREE.BoxGeometry(13.0, railH, railW);
  const railSide = new THREE.BoxGeometry(railW, railH, 11.1);
  [[0, 0.17, 5.975], [0, 0.17, -5.975]].forEach(p => {
    const m = new THREE.Mesh(railTopBot, woodMat);
    m.position.set(p[0], p[1], p[2]); m.castShadow = true; m.receiveShadow = true; scene.add(m);
  });
  [[5.975, 0.17, 0], [-5.975, 0.17, 0]].forEach(p => {
    const m = new THREE.Mesh(railSide, woodMat);
    m.position.set(p[0], p[1], p[2]); m.castShadow = true; m.receiveShadow = true; scene.add(m);
  });
  // 프레임 안쪽 골드 인레이
  const trimLong = new THREE.BoxGeometry(11.1, 0.035, 0.05);
  const trimSide = new THREE.BoxGeometry(0.05, 0.035, 11.1);
  [[0, 0.335, 5.52], [0, 0.335, -5.52]].forEach(p => {
    const m = new THREE.Mesh(trimLong, goldMat); m.position.set(p[0], p[1], p[2]); scene.add(m);
  });
  [[5.52, 0.335, 0], [-5.52, 0.335, 0]].forEach(p => {
    const m = new THREE.Mesh(trimSide, goldMat); m.position.set(p[0], p[1], p[2]); scene.add(m);
  });
  // 네 모서리 골드 캡
  const capGeo = new RoundedBoxGeometry(1.02, railH + 0.025, 1.02, 2, 0.08);
  [[5.99, 5.99], [5.99, -5.99], [-5.99, 5.99], [-5.99, -5.99]].forEach(([x, z]) => {
    const m = new THREE.Mesh(capGeo, goldMat);
    m.position.set(x, 0.185, z); m.castShadow = true; m.receiveShadow = true; scene.add(m);
  });

  // 중앙 딥그린 펠트
  const feltTex = makeFeltTexture();
  const felt = new THREE.Mesh(new THREE.PlaneGeometry(9.04, 9.04), new THREE.MeshStandardMaterial({ map: feltTex, roughness: 0.96, metalness: 0 }));
  felt.rotation.x = -Math.PI / 2; felt.position.y = 0.012; felt.receiveShadow = true;
  scene.add(felt);

  // 중앙 골드 링
  const ringMat = new THREE.MeshStandardMaterial({ color: 0xd9b25e, roughness: 0.3, metalness: 0.95 });
  const r1 = new THREE.Mesh(new THREE.RingGeometry(4.08, 4.2, 96), ringMat);
  r1.rotation.x = -Math.PI / 2; r1.position.y = 0.02; scene.add(r1);
  const r2 = new THREE.Mesh(new THREE.RingGeometry(4.32, 4.36, 96), new THREE.MeshBasicMaterial({ color: 0xd9b25e, transparent: true, opacity: 0.55 }));
  r2.rotation.x = -Math.PI / 2; r2.position.y = 0.02; scene.add(r2);

  // 펠트 워드마크
  const wmTex = makeWordmarkTexture();
  const wm = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.1), new THREE.MeshBasicMaterial({ map: wmTex, transparent: true, depthWrite: false }));
  wm.rotation.x = -Math.PI / 2; wm.position.set(0, 0.022, 3.55);
  scene.add(wm);

  // 40칸 타일
  const tileBaseGeo = new THREE.BoxGeometry(0.94, TILE_H, 0.94);
  const tileTopGeo = new THREE.PlaneGeometry(0.94, 0.94);
  for (let i = 0; i < T.length; i++) {
    const t = T[i];
    const { x, z } = tileXZ(i);
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = tileRotY(i);

    const base = new THREE.Mesh(tileBaseGeo, ivoryMat);
    base.position.y = TILE_H / 2;
    base.castShadow = false; base.receiveShadow = true;

    const tex = drawTileTexture(t);
    const topMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0.03 });
    const top = new THREE.Mesh(tileTopGeo, topMat);
    top.rotation.x = -Math.PI / 2;
    top.position.y = TILE_H + 0.002;
    top.receiveShadow = true;
    top.userData.idx = i;

    const frame = new THREE.Mesh(tileTopGeo, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0.98 }));
    frame.rotation.x = -Math.PI / 2;
    frame.position.y = TILE_H + 0.008;
    frame.visible = false;
    frame.raycast = () => {};

    g.add(base, top, frame);
    scene.add(g);
    tileGroups.push(g);
    pickMeshes.push(top);
    frameMeshes.push(frame);
  }

  // 우주여행 하이라이트 링 (칸별)
  const hlRingGeo = new THREE.RingGeometry(0.29, 0.4, 40);
  const hlGlowGeo = new THREE.CircleGeometry(0.37, 32);
  for (let i = 0; i < 40; i++) {
    const { x, z } = tileXZ(i);
    const hg = new THREE.Group();
    hg.position.set(x, TILE_H + 0.03, z);
    const ring = new THREE.Mesh(hlRingGeo, new THREE.MeshBasicMaterial({ color: 0xffd54a, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2;
    const glow = new THREE.Mesh(hlGlowGeo, new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.10, side: THREE.DoubleSide, depthWrite: false }));
    glow.rotation.x = -Math.PI / 2;
    hg.add(glow, ring);
    hg.visible = false;
    hg.raycast = () => {};
    scene.add(hg);
    highlightGroups.push(hg);
  }

  // 소유자 프레임 텍스처 (플레이어 색별)
  D.TOKENS.forEach(tk => { ownerFrameTex[tk.color] = drawOwnerFrame(tk.color); });
}

function buildGlobe() {
  globeGroup = new THREE.Group();
  globeGroup.position.set(0, 0, -0.15);

  // 받침대
  const pedMat = new THREE.MeshStandardMaterial({ color: 0x2b1c10, roughness: 0.45, metalness: 0.35 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd9b25e, roughness: 0.28, metalness: 0.95 });
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.62, 0.16, 32), pedMat);
  ped.position.y = 0.08; ped.castShadow = true; ped.receiveShadow = true;
  globeGroup.add(ped);
  const pedRing = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.035, 10, 48), goldMat);
  pedRing.rotation.x = Math.PI / 2; pedRing.position.y = 0.17;
  globeGroup.add(pedRing);

  // 로우폴리 지구본
  const earthTex = makeEarthTexture();
  const globeGeo = new THREE.IcosahedronGeometry(1.02, 2);
  const globeMat = new THREE.MeshStandardMaterial({ map: earthTex, roughness: 0.55, metalness: 0.12, flatShading: true });
  globeMesh = new THREE.Mesh(globeGeo, globeMat);
  globeMesh.position.y = 1.55;
  globeMesh.castShadow = true;
  globeMesh.rotation.z = 0.18;
  globeGroup.add(globeMesh);

  // 골드 대륙 윤곽선 살짝 (wireframe 느낌의 얇은 외곽)
  const wire = new THREE.Mesh(new THREE.IcosahedronGeometry(1.035, 2), new THREE.MeshBasicMaterial({ color: 0xf4d47c, wireframe: true, transparent: true, opacity: 0.10 }));
  wire.position.y = 1.55; wire.rotation.z = 0.18;
  globeGroup.add(wire);

  // 회전하는 골드 링
  ringGroup = new THREE.Group();
  ringGroup.position.y = 1.55;
  ringA = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.032, 12, 96), goldMat);
  ringA.rotation.x = Math.PI / 2 - 0.42; ringA.rotation.y = 0.2;
  ringB = new THREE.Mesh(new THREE.TorusGeometry(1.58, 0.016, 10, 96), new THREE.MeshStandardMaterial({ color: 0xf4d47c, roughness: 0.25, metalness: 0.95, transparent: true, opacity: 0.85 }));
  ringB.rotation.x = Math.PI / 2 + 0.5; ringB.rotation.z = 0.4;
  ringGroup.add(ringA, ringB);
  globeGroup.add(ringGroup);

  // 작은 별 장식 (궤도 위 점)
  const starMat = new THREE.MeshBasicMaterial({ color: 0xffe9a8 });
  for (let k = 0; k < 6; k++) {
    const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.045), starMat);
    const a = (k / 6) * Math.PI * 2;
    st.position.set(Math.cos(a) * 1.58, 1.55 + Math.sin(a * 2) * 0.85, Math.sin(a) * 1.58 * 0.45);
    st.userData.orbit = a;
    globeGroup.add(st);
    if (!globeGroup.userData.stars) globeGroup.userData.stars = [];
    globeGroup.userData.stars.push(st);
  }
  scene.add(globeGroup);
}

/* ---------- 주사위 ---------- */
const FACE_NORMALS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const FACE_VALUES = [1, 6, 2, 5, 3, 4];

function makePipTexture(v) {
  const S = 256;
  const c = mkCanvas(S, S);
  const x = c.getContext('2d');
  const bg = x.createLinearGradient(0, 0, S, S);
  bg.addColorStop(0, '#fffdf6'); bg.addColorStop(1, '#efe4cc');
  x.fillStyle = bg; x.fillRect(0, 0, S, S);
  x.strokeStyle = '#d8c7a2'; x.lineWidth = 12;
  rr(x, 12, 12, S - 24, S - 24, 38); x.stroke();
  const P = { 1: [[128, 128]], 2: [[76, 76], [180, 180]], 3: [[70, 70], [128, 128], [186, 186]], 4: [[76, 76], [180, 76], [76, 180], [180, 180]], 5: [[72, 72], [184, 72], [128, 128], [72, 184], [184, 184]], 6: [[80, 70], [176, 70], [80, 128], [176, 128], [80, 186], [176, 186]] };
  const pts = P[v] || P[1];
  const rad = v === 1 ? 36 : 23;
  pts.forEach(([px, py]) => {
    const pg = x.createRadialGradient(px - 8, py - 8, 2, px, py, rad);
    if (v === 1) { pg.addColorStop(0, '#e0574b'); pg.addColorStop(1, '#8f241c'); }
    else { pg.addColorStop(0, '#4a3a2a'); pg.addColorStop(1, '#1d150e'); }
    x.fillStyle = pg;
    x.beginPath(); x.arc(px, py, rad, 0, Math.PI * 2); x.fill();
  });
  return toTexture(c);
}
function quatForValue(v, yaw) {
  const idx = FACE_VALUES.indexOf(v);
  const n = new THREE.Vector3(...FACE_NORMALS[idx]);
  const qAlign = new THREE.Quaternion().setFromUnitVectors(n, new THREE.Vector3(0, 1, 0));
  const qYaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw || 0);
  return qYaw.multiply(qAlign);
}
function buildDice() {
  const geom = new RoundedBoxGeometry(DIE_SIZE, DIE_SIZE, DIE_SIZE, 4, 0.085);
  const texs = {};
  for (let v = 1; v <= 6; v++) texs[v] = makePipTexture(v);
  // 재질 순서: +X, -X, +Y, -Y, +Z, -Z → 값 [1,6,2,5,3,4]
  const mats = FACE_VALUES.map(v => new THREE.MeshStandardMaterial({ map: texs[v], roughness: 0.34, metalness: 0.02 }));
  const home = [{ x: -1.35, z: 2.35 }, { x: 1.35, z: 2.35 }];
  for (let k = 0; k < 2; k++) {
    const m = new THREE.Mesh(geom, mats);
    m.castShadow = true;
    m.position.set(home[k].x, DIE_Y, home[k].z);
    m.quaternion.copy(quatForValue(1, 0.3));
    scene.add(m);
    dice.push(m);
  }
}
function snapDice(d1, d2) {
  const home = [{ x: -1.35, z: 2.35 }, { x: 1.35, z: 2.35 }];
  dice[0].position.set(home[0].x, DIE_Y, home[0].z);
  dice[1].position.set(home[1].x, DIE_Y, home[1].z);
  dice[0].quaternion.copy(quatForValue(d1, 0.4));
  dice[1].quaternion.copy(quatForValue(d2, -0.5));
  dice[0].scale.set(1, 1, 1); dice[1].scale.set(1, 1, 1);
  diceShown = [d1, d2];
}
function getDiceUp() {
  return dice.map(m => {
    let best = -1, bestY = -2;
    FACE_NORMALS.forEach((n, i) => {
      const v = new THREE.Vector3(...n).applyQuaternion(m.quaternion);
      if (v.y > bestY) { bestY = v.y; best = i; }
    });
    return FACE_VALUES[best];
  });
}
function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function easeOutBack(t) { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
function smooth(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }

function rollDice(d1, d2, ms) {
  if (!S.ok) return Promise.resolve();
  const dur = Math.max(0.38, (ms || 900) / 1000);
  return new Promise(resolve => {
    const land = [
      new THREE.Vector3(-1.3 + (Math.random() - 0.5) * 0.5, DIE_Y, 2.3 + (Math.random() - 0.5) * 0.5),
      new THREE.Vector3(1.3 + (Math.random() - 0.5) * 0.5, DIE_Y, 2.3 + (Math.random() - 0.5) * 0.5)
    ];
    const starts = [
      new THREE.Vector3(-0.3, 2.2, 0.7),
      new THREE.Vector3(0.4, 2.35, 0.5)
    ];
    const targets = [quatForValue(d1, Math.random() * Math.PI * 2), quatForValue(d2, Math.random() * Math.PI * 2)];
    const wilds = [];
    for (let k = 0; k < 2; k++) {
      const axis = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
      wilds.push({ axis, spin: (5 + Math.random() * 3) * Math.PI * 2 * (Math.random() > 0.5 ? 1 : -1), startQ: new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6)) });
    }
    const qTmp = new THREE.Quaternion(), qWild = new THREE.Quaternion();
    const from = dice.map(m => m.position.clone());
    addAnim(dur, p => {
      for (let k = 0; k < 2; k++) {
        const m = dice[k];
        const pos = new THREE.Vector3().lerpVectors(starts[k], land[k], easeOutCubic(p));
        // 2번 바운스
        const hops = 2.2;
        const hp = p * hops;
        const seg = Math.floor(hp);
        const local = hp - seg;
        const amp = 0.85 / (seg + 1);
        const bounce = (p < 0.985) ? Math.pow(Math.max(0, Math.sin(Math.PI * local)), 0.9) * amp : 0;
        pos.y = DIE_Y + bounce + (1 - p) * 0.15;
        m.position.copy(pos);
        // 회전: 텀블링 → 착지 직전 목표 방향으로 수렴
        qTmp.setFromAxisAngle(wilds[k].axis, wilds[k].spin * (1 - p) * 0.85);
        qWild.copy(qTmp).multiply(wilds[k].startQ);
        const landK = smooth((p - 0.68) / 0.32);
        m.quaternion.copy(qWild).slerp(targets[k], landK);
        const sq = 1 + Math.sin(Math.PI * Math.min(1, Math.max(0, local))) * (p < 0.95 ? 0.04 : 0);
        m.scale.set(sq, 2 - sq, sq);
      }
    }, () => {
      for (let k = 0; k < 2; k++) { dice[k].position.copy(land[k]); dice[k].quaternion.copy(targets[k]); dice[k].scale.set(1, 1, 1); }
      diceShown = [d1, d2];
      resolve();
    });
  });
}

/* ---------- 플레이어 말 토큰 ---------- */
function mat(color, rough, metal) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough == null ? 0.42 : rough, metalness: metal == null ? 0.15 : metal });
}
function buildCar(colorMain, colorDark) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.12, 0.21, 3, 0.045), mat(colorMain));
  body.position.y = 0.12;
  const cabin = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.1, 0.17, 3, 0.04), mat(colorMain, 0.3, 0.25));
  cabin.position.set(-0.01, 0.215, 0);
  const glass = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.055, 0.175, 2, 0.02), new THREE.MeshStandardMaterial({ color: 0xbfe6ff, roughness: 0.15, metalness: 0.4 }));
  glass.position.set(-0.01, 0.225, 0);
  const wheelMat = mat(0x1c1a18, 0.8, 0.05);
  const wheelGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.045, 12);
  [[-0.115, 0.055, 0.105], [0.115, 0.055, 0.105], [-0.115, 0.055, -0.105], [0.115, 0.055, -0.105]].forEach(([x, y, z]) => {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.rotation.x = Math.PI / 2; w.position.set(x, y, z);
    g.add(w);
  });
  // 헤드라이트
  [[-0.1], [0.1]].forEach(([x]) => {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfff2b0 }));
    l.position.set(x, 0.125, 0.108); g.add(l);
  });
  g.add(body, cabin, glass);
  g.rotation.y = 0.35;
  return g;
}
function buildBoat(colorMain) {
  const g = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.07, 0.16, 4, 1), mat(colorMain, 0.4, 0.1));
  hull.rotation.y = Math.PI / 4; hull.scale.set(1.25, 1, 0.62); hull.position.y = 0.09;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.025, 0.11), mat(0xf5ead2, 0.6, 0.05));
  deck.position.y = 0.17;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 6), mat(0x6b4a2b, 0.7, 0.05));
  mast.position.y = 0.33;
  const sailGeo = new THREE.ConeGeometry(0.11, 0.24, 3);
  const sail = new THREE.Mesh(sailGeo, mat(0xfffaf0, 0.55, 0.02));
  sail.position.set(0.045, 0.34, 0); sail.scale.set(0.8, 1, 0.18); sail.rotation.y = Math.PI / 2;
  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.035, 0.006), mat(0xffd45a, 0.5, 0.2));
  flag.position.set(0.03, 0.47, 0);
  g.add(hull, deck, mast, sail, flag);
  g.rotation.y = -0.35;
  return g;
}
function buildBalloon(colorMain) {
  const g = new THREE.Group();
  const balloon = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), mat(colorMain, 0.35, 0.1));
  balloon.scale.set(1, 1.15, 1); balloon.position.y = 0.34;
  // 세로 줄무늬 (골드 밴드)
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.136, 0.012, 8, 24), mat(0xfff1c4, 0.4, 0.3));
  band.rotation.x = Math.PI / 2; band.position.y = 0.34;
  const basket = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.065, 0.075), mat(0x7a4f25, 0.8, 0.05));
  basket.position.y = 0.06;
  const ropeMat = mat(0x54402a, 0.8, 0.05);
  for (let k = 0; k < 4; k++) {
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.13, 5), ropeMat);
    const a = k * Math.PI / 2 + Math.PI / 4;
    rope.position.set(Math.cos(a) * 0.045, 0.17, Math.sin(a) * 0.045);
    g.add(rope);
  }
  g.add(balloon, band, basket);
  return g;
}
function buildHat(colorMain) {
  const g = new THREE.Group();
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.028, 20), mat(colorMain, 0.5, 0.12));
  brim.position.y = 0.09;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.115, 0.21, 20), mat(colorMain, 0.5, 0.12));
  crown.position.y = 0.205;
  const bandM = new THREE.Mesh(new THREE.CylinderGeometry(0.117, 0.119, 0.045, 20), mat(0xffd45a, 0.3, 0.7));
  bandM.position.y = 0.14;
  g.add(brim, crown, bandM);
  return g;
}

function buildTokens() {
  const baseGeo = new THREE.CylinderGeometry(0.175, 0.195, 0.045, 24);
  const ringGeo = new THREE.TorusGeometry(0.21, 0.026, 8, 32);
  const ringMat = new THREE.MeshStandardMaterial({ color: 0xffd45a, emissive: 0xffb300, emissiveIntensity: 0.85, roughness: 0.3, metalness: 0.6 });
  for (let pid = 0; pid < 4; pid++) {
    const tk = D.TOKENS[pid];
    const root = new THREE.Group();
    const base = new THREE.Mesh(baseGeo, mat(tk.color, 0.35, 0.35));
    base.position.y = 0.022; base.castShadow = true; base.receiveShadow = true;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.018, 24), mat(tk.dark, 0.4, 0.3));
    rim.position.y = 0.012;
    root.add(rim, base);

    let fig;
    if (pid === 0) fig = buildCar(tk.color, tk.dark);
    else if (pid === 1) fig = buildBoat(tk.color);
    else if (pid === 2) fig = buildBalloon(tk.color);
    else fig = buildHat(tk.color);
    fig.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    root.add(fig);

    const cr = new THREE.Mesh(ringGeo, ringMat);
    cr.rotation.x = Math.PI / 2; cr.position.y = 0.03; cr.visible = false;
    root.add(cr);

    root.position.set(0, TOKEN_Y, 0);
    root.userData = { pid, fig, ring: cr, baseY: TOKEN_Y };
    root.visible = false;
    scene.add(root);
    tokenObjs.push({ group: root, fig, ring: cr, baseY: TOKEN_Y, off: TOKEN_OFFS[pid] });
  }
}
function tokenBasePos(pid, idx) {
  const p = tileXZ(idx); const off = TOKEN_OFFS[pid % 4];
  return new THREE.Vector3(p.x + off.x, TOKEN_Y, p.z + off.z);
}
function placeToken(pid, idx) {
  const t = tokenObjs[pid]; if (!t) return;
  const v = tokenBasePos(pid, idx);
  t.group.position.copy(v);
}
function hopToken(pid, toIdx, ms) {
  if (!S.ok) return Promise.resolve();
  const tok = tokenObjs[pid]; if (!tok) return Promise.resolve();
  animatingPids.add(pid);
  const from = tok.group.position.clone();
  const dest = tokenBasePos(pid, toIdx);
  const dist = from.distanceTo(dest);
  const dur = Math.max(0.1, (ms || 150) / 1000);
  const height = 0.42 + Math.min(0.45, dist * 0.12);
  return addAnim(dur, p => {
    tok.group.position.x = from.x + (dest.x - from.x) * p;
    tok.group.position.z = from.z + (dest.z - from.z) * p;
    tok.group.position.y = tok.baseY + Math.sin(Math.PI * p) * height;
    tok.fig.rotation.z = Math.sin(Math.PI * p) * 0.18;
  }, () => {
    tok.group.position.copy(dest);
    tok.fig.rotation.z = 0;
    animatingPids.delete(pid);
    squashAnims.push({ tok, t0: clockNow, dur: 0.17 });
  });
}
function flyToken(pid, toIdx, ms) {
  if (!S.ok) return Promise.resolve();
  const tok = tokenObjs[pid]; if (!tok) return Promise.resolve();
  animatingPids.add(pid);
  const from = tok.group.position.clone();
  const dest = tokenBasePos(pid, toIdx);
  const dur = Math.max(0.25, (ms || 420) / 1000);
  return addAnim(dur, p => {
    const e = easeInOutCubic(p);
    tok.group.position.x = from.x + (dest.x - from.x) * e;
    tok.group.position.z = from.z + (dest.z - from.z) * e;
    tok.group.position.y = tok.baseY + Math.sin(Math.PI * p) * 1.5;
    tok.fig.rotation.y = p * Math.PI * 2;
    const sc = 1 + Math.sin(Math.PI * p) * 0.18;
    tok.group.scale.set(sc, sc, sc);
  }, () => {
    tok.group.position.copy(dest);
    tok.group.scale.set(1, 1, 1);
    tok.fig.rotation.y = 0;
    animatingPids.delete(pid);
    squashAnims.push({ tok, t0: clockNow, dur: 0.2 });
  });
}

/* ---------- 건물 미니어처 ---------- */
function makeGableRoof(w, h, d, material) {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0); shape.lineTo(w / 2, 0); shape.lineTo(0, h); shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
  geo.translate(0, 0, -d / 2);
  const m = new THREE.Mesh(geo, material);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
const COLORS = {
  wall: 0xfbf2df, door: 0x6b4a2b, roofBase: 0xa8572f, gold: 0xd9b25e, crimson: 0xa92634, cream: 0xf3dfb5, dark: 0x2c231c
};
function ownerColor(pid) { return D.TOKENS[pid % 4] ? new THREE.Color(D.TOKENS[pid % 4].color) : new THREE.Color(0x888888); }

function makeHouseGroup(ownerHex, count) {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: COLORS.wall, roughness: 0.7 });
  const roofMat = new THREE.MeshStandardMaterial({ color: ownerHex, roughness: 0.5, metalness: 0.08 });
  const doorMat = new THREE.MeshStandardMaterial({ color: COLORS.door, roughness: 0.7 });
  const w = 0.135, d = 0.125, h = 0.115;
  const bodyGeo = new THREE.BoxGeometry(w, h, d);
  const doorGeo = new THREE.BoxGeometry(0.035, 0.05, 0.012);
  const xs = count === 1 ? [0] : count === 2 ? [-0.09, 0.09] : [-0.155, 0, 0.155];
  xs.forEach(ox => {
    const hg = new THREE.Group();
    hg.position.x = ox;
    const body = new THREE.Mesh(bodyGeo, wallMat); body.position.y = h / 2; body.castShadow = true; body.receiveShadow = true;
    const roof = makeGableRoof(w + 0.045, 0.085, d + 0.045, roofMat); roof.position.y = h;
    const door = new THREE.Mesh(doorGeo, doorMat); door.position.set(0, 0.028, d / 2 + 0.003);
    hg.add(body, roof, door);
    g.add(hg);
  });
  return g;
}
function makeTower(ownerHex, winTex) {
  const g = new THREE.Group();
  const sideMat = new THREE.MeshStandardMaterial({ map: winTex, roughness: 0.5, metalness: 0.25 });
  const topMat = new THREE.MeshStandardMaterial({ color: 0x2e3d48, roughness: 0.6, metalness: 0.2 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.54, 0.3), [sideMat, sideMat, topMat, topMat, sideMat, sideMat]);
  body.position.y = 0.27; body.castShadow = true; body.receiveShadow = true;
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.045, 0.34), new THREE.MeshStandardMaterial({ color: ownerHex, roughness: 0.5, metalness: 0.2 }));
  cap.position.y = 0.56;
  const cap2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.2), new THREE.MeshStandardMaterial({ color: COLORS.gold, roughness: 0.3, metalness: 0.85 }));
  cap2.position.y = 0.61;
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 6), new THREE.MeshStandardMaterial({ color: 0xd9b25e, metalness: 0.9, roughness: 0.3 }));
  ant.position.y = 0.7;
  g.add(body, cap, cap2, ant);
  return g;
}
function makeHotel(ownerHex, winTex) {
  const g = new THREE.Group();
  const winMat = new THREE.MeshStandardMaterial({ map: winTex, roughness: 0.45, metalness: 0.25 });
  const goldMat = new THREE.MeshStandardMaterial({ color: COLORS.gold, roughness: 0.26, metalness: 0.92 });
  const redMat = new THREE.MeshStandardMaterial({ color: COLORS.crimson, roughness: 0.5, metalness: 0.12 });
  const creamMat = new THREE.MeshStandardMaterial({ color: COLORS.cream, roughness: 0.6 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.07, 0.44), goldMat);
  base.position.y = 0.035; base.castShadow = true; base.receiveShadow = true;
  const t1 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.26, 0.36), [winMat, winMat, creamMat, creamMat, winMat, winMat]);
  t1.position.y = 0.07 + 0.13; t1.castShadow = true;
  const trim1 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.035, 0.4), goldMat);
  trim1.position.y = 0.34;
  const t2 = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.28, 0.27), redMat);
  t2.position.y = 0.358 + 0.14; t2.castShadow = true;
  const win2 = new THREE.Mesh(new THREE.BoxGeometry(0.276, 0.28, 0.276), [new THREE.MeshStandardMaterial({ map: winTex, roughness: 0.45, metalness: 0.25, transparent: true, opacity: 0.0 })]);
  // 작은 골드 창 장식 (t2 앞뒤)
  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.278, 0.035, 0.278), goldMat);
  strip.position.y = 0.56;
  const t3 = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.19, 0.17), creamMat);
  t3.position.y = 0.585 + 0.095; t3.castShadow = true;
  const trim3 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.03, 0.2), goldMat);
  trim3.position.y = 0.785;
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.28, 4), goldMat);
  spire.position.y = 0.8 + 0.14; spire.rotation.y = Math.PI / 4; spire.castShadow = true;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), goldMat);
  ball.position.y = 0.8 + 0.28 + 0.035;
  // 옥상 미니 창
  const litGeo = new THREE.BoxGeometry(0.03, 0.045, 0.012);
  const litMat = new THREE.MeshBasicMaterial({ color: 0xffe9a8 });
  [[-0.06, 0.6, 0.139], [0.06, 0.6, 0.139], [-0.06, 0.49, 0.139], [0.06, 0.49, 0.139]].forEach(([x, y, z]) => {
    const l = new THREE.Mesh(litGeo, litMat); l.position.set(x, y, z); g.add(l);
  });
  g.add(base, t1, trim1, t2, strip, t3, trim3, spire, ball);
  return g;
}

function createBuildingGroup(idx, level, owner) {
  const t = T[idx];
  if (!t || t.type !== 'city') return null;
  const f = tileFrame(idx);
  const ownerHex = D.TOKENS[owner % 4].color;
  const g = new THREE.Group();
  // 소유자 색 받침판
  const plateW = level >= 4 ? 0.56 : 0.64, plateD = level >= 4 ? 0.56 : 0.5;
  const plate = new THREE.Mesh(new RoundedBoxGeometry(plateW, 0.032, plateD, 2, 0.025), new THREE.MeshStandardMaterial({ color: ownerHex, roughness: 0.5, metalness: 0.35 }));
  plate.position.y = 0.016; plate.receiveShadow = true;
  g.add(plate);
  let inner;
  if (level <= 3) inner = makeHouseGroup(ownerHex, level);
  else if (level === 4) inner = makeTower(ownerHex, textures.window);
  else inner = makeHotel(ownerHex, textures.window);
  inner.position.y = 0.032;
  g.add(inner);

  // 타일의 안쪽 방향으로 배치 + 회전
  const px = f.p.x + f.inx * 0.2, pz = f.p.z + f.inz * 0.2;
  g.position.set(px, TILE_H, pz);
  g.rotation.y = Math.atan2(f.inx, f.inz);
  g.userData = { idx, level, owner, baseY: TILE_H };
  g.scale.setScalar(0.01);
  scene.add(g);
  return g;
}

let spawnSeq = 1;
function spawnBuilding(idx, want, instant) {
  const group = createBuildingGroup(idx, want.level, want.owner);
  if (!group) return;
  const id = spawnSeq++;
  buildings[idx] = { level: want.level, owner: want.owner, group, id };
  group.userData.spawnId = id;
  if (instant) {
    group.scale.setScalar(1);
    group.position.y = TILE_H;
  } else {
    popAnims.push({ obj: group, t0: clockNow, dur: 0.42, kind: 'in', baseY: TILE_H, id });
  }
}
function despawnBuilding(idx, instant) {
  const cur = buildings[idx];
  if (!cur) return;
  delete buildings[idx];
  if (instant) { scene.remove(cur.group); return; }
  cur.group.userData.spawnId = -1;
  fadingGroups.push(cur.group);
  popAnims.push({ obj: cur.group, t0: clockNow, dur: 0.24, kind: 'out', baseY: cur.group.position.y, id: -1 });
  // out 애니메이션이 끝나면 제거
  addAnim(0.24, p => {
    cur.group.scale.setScalar(Math.max(0.01, 1 - p));
    cur.group.rotation.z = p * 0.35;
  }, () => {
    scene.remove(cur.group);
    const i = fadingGroups.indexOf(cur.group); if (i >= 0) fadingGroups.splice(i, 1);
  });
}
function syncBuildings(s, instant) {
  const want = {};
  for (let i = 0; i < T.length; i++) {
    if (T[i].type === 'city' && s.owners[i] !== null && s.owners[i] !== undefined && (s.levels[i] || 0) > 0) {
      want[i] = { level: s.levels[i], owner: s.owners[i] };
    }
  }
  for (let i = 0; i < T.length; i++) {
    const cur = buildings[i], w = want[i];
    if (!w) { if (cur) despawnBuilding(i, instant); continue; }
    if (!cur) { spawnBuilding(i, w, instant); continue; }
    if (cur.level === w.level && cur.owner === w.owner) continue;
    // 단계/소유 변경 → 기존 제거 후 새로
    if (cur.owner === w.owner && cur.level > w.level && !instant) {
      despawnBuilding(i, false);
      spawnBuilding(i, w, false);
    } else if (cur.owner === w.owner && cur.level < w.level && !instant) {
      despawnBuilding(i, true);
      spawnBuilding(i, w, false);
    } else {
      despawnBuilding(i, true);
      spawnBuilding(i, w, instant);
    }
  }
}

/* ---------- 파티클 ---------- */
let coinGeo = null, coinMat = null, sparkGeo = null, sparkMat = null;
function buildBurstGeo() {
  coinGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.022, 10);
  coinMat = new THREE.MeshStandardMaterial({ color: 0xffcf4a, roughness: 0.28, metalness: 0.9, emissive: 0x7a5200, emissiveIntensity: 0.35 });
  sparkGeo = new THREE.OctahedronGeometry(0.06);
  sparkMat = new THREE.MeshBasicMaterial({ color: 0xffe9a8 });
}
function burst(idx, kind) {
  if (!S.ok) return;
  const p = tileXZ(idx);
  const n = kind === 'spark' ? 10 : 14;
  for (let i = 0; i < n; i++) {
    const isSpark = kind === 'spark' || i % 3 === 0;
    const m = new THREE.Mesh(isSpark ? sparkGeo : coinGeo, isSpark ? sparkMat : coinMat);
    m.position.set(p.x + (Math.random() - 0.5) * 0.25, 0.35, p.z + (Math.random() - 0.5) * 0.25);
    if (!isSpark) m.rotation.x = Math.PI / 2;
    scene.add(m);
    const vx = (Math.random() - 0.5) * 1.7, vz = (Math.random() - 0.5) * 1.7, vy = 1.7 + Math.random() * 1.5;
    const dur = 0.62 + Math.random() * 0.3;
    const spin = (Math.random() - 0.5) * 14;
    addAnim(dur, t => {
      m.position.x = p.x + vx * t;
      m.position.z = p.z + vz * t;
      m.position.y = 0.35 + vy * t - 2.4 * t * t;
      m.rotation.y += spin * 0.016; m.rotation.z += spin * 0.011;
      const sc = Math.max(0.01, 1 - Math.max(0, t - 0.55) / 0.45);
      m.scale.setScalar(sc);
    }, () => { scene.remove(m); });
  }
}

/* ============================================================
   카메라 · 뷰
   ============================================================ */
function getBand() {
  const w = window.innerWidth, h = window.innerHeight;
  let topPx = 56, botPx = h - 12;
  const topEl = document.getElementById('topbar');
  const botEl = document.getElementById('bottomCard');
  if (topEl) { const r = topEl.getBoundingClientRect(); if (r.height > 0) topPx = r.bottom; }
  if (botEl) { const r = botEl.getBoundingClientRect(); if (r.height > 0) botPx = r.top; }
  topPx = Math.max(0, Math.min(h * 0.32, topPx));
  botPx = Math.min(h, Math.max(h * 0.55, botPx));
  if (botPx - topPx < h * 0.32) { topPx = h * 0.1; botPx = h * 0.85; }
  return { w, h, topPx, botPx, bandH: botPx - topPx, centerY: (topPx + botPx) / 2 };
}
const FIT_CORNERS = [
  [-6.45, 0.0, -6.45], [6.45, 0.0, -6.45], [-6.45, 0.0, 6.45], [6.45, 0.0, 6.45],
  [-6.45, 0.36, -6.45], [6.45, 0.36, 6.45], [-6.45, 0.36, 6.45], [6.45, 0.36, -6.45],
  [0, 2.72, 0]
];
function computeView(name) {
  const band = getBand();
  const aspect = band.w / band.h;
  const mode = band.w < 700 ? 'mobile' : 'desktop';
  camera.aspect = aspect;
  camera.fov = 40;
  let target, dir, fixedDist = null;
  if (name === 'follow') {
    const p = state ? state.players[state.cur] : null;
    let tp = new THREE.Vector3(0, TOKEN_Y, 0);
    if (p && tokenObjs[p.id]) {
      if (p.bankrupt || state.phase === 'gameover') tp = new THREE.Vector3(0, 0.3, 0);
      else tp = tokenObjs[p.id].group.position.clone();
    }
    target = new THREE.Vector3(tp.x, 0.3, tp.z);
    // 말이 있는 칸의 바깥쪽(보드 중심 반대 방향)에서 비스듬히 내려다보아 타일 글씨가 바르게 보이게
    const rl = Math.hypot(tp.x, tp.z);
    const rx = rl > 0.01 ? tp.x / rl : 0, rz = rl > 0.01 ? tp.z / rl : 1;
    dir = new THREE.Vector3(rx * 0.63, 0.78, rz * 0.63).normalize();
    fixedDist = mode === 'mobile' ? 12.8 : 9.4;
  } else if (name === 'top') {
    target = new THREE.Vector3(0, 0.1, 0.05);
    dir = new THREE.Vector3(0, 1, 0.008).normalize();
  } else {
    target = new THREE.Vector3(0, 0.25, 0.05);
    dir = new THREE.Vector3(0, mode === 'mobile' ? 0.84 : 0.8, mode === 'mobile' ? 0.545 : 0.6).normalize();
  }
  let shiftPx = band.h / 2 - band.centerY;
  camera.setViewOffset(band.w, band.h, 0, shiftPx, band.w, band.h);
  camera.updateProjectionMatrix();

  let dist = fixedDist || 24;
  if (!fixedDist) {
    const fits = d => {
      camera.position.copy(target).addScaledVector(dir, d);
      camera.lookAt(target);
      camera.updateMatrixWorld();
      let maxX = 0, minY = 1e9, maxY = -1e9;
      for (const c of FIT_CORNERS) {
        const v = new THREE.Vector3(c[0], c[1], c[2]).project(camera);
        maxX = Math.max(maxX, Math.abs(v.x));
        minY = Math.min(minY, v.y); maxY = Math.max(maxY, v.y);
      }
      const topY = (1 - (maxY * 0.5 + 0.5)) * band.h;
      const botY = (1 - (minY * 0.5 + 0.5)) * band.h;
      return maxX <= 0.94 && (botY - topY) <= band.bandH * 0.94;
    };
    let lo = 5, hi = 130;
    for (let k = 0; k < 30; k++) {
      const mid = (lo + hi) / 2;
      if (fits(mid)) hi = mid; else lo = mid;
    }
    dist = hi;
  }
  // 밴드 중앙 정렬 (view offset으로 상하 미세 조정)
  for (let iter = 0; iter < 4; iter++) {
    camera.position.copy(target).addScaledVector(dir, dist);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    let minY = 1e9, maxY = -1e9;
    const pts = fixedDist ? [target.clone().add(new THREE.Vector3(-3, -0.3, -3)), target.clone().add(new THREE.Vector3(3, 0.8, 3))] : FIT_CORNERS.map(c => new THREE.Vector3(c[0], c[1], c[2]));
    for (const c of pts) {
      const v = c.clone().project(camera);
      minY = Math.min(minY, v.y); maxY = Math.max(maxY, v.y);
    }
    const topY = (1 - (maxY * 0.5 + 0.5)) * band.h;
    const botY = (1 - (minY * 0.5 + 0.5)) * band.h;
    const curCenter = (topY + botY) / 2;
    const diff = curCenter - band.centerY;
    if (Math.abs(diff) < 1.2) break;
    shiftPx += diff;
    camera.setViewOffset(band.w, band.h, 0, shiftPx, band.w, band.h);
    camera.updateProjectionMatrix();
  }
  const pos = target.clone().addScaledVector(dir, dist);
  return { band, pos, target, aspect, fov: 40, shiftPx };
}

function flushControlsDamping() {
  if (!controls) return;
  // 이전 드래그의 관성 회전(sphericalDelta)을 즉시 비운다 — 프리셋 전환이 남은 관성에 끌려가지 않게
  const damp = controls.enableDamping;
  controls.enableDamping = false;
  controls.update();
  controls.enableDamping = damp;
}

function applyView(name, instant) {
  if (!S.ok) return;
  flushControlsDamping();
  viewName = name;
  const dest = computeView(name);
  if (!dest) return;
  camera.aspect = dest.aspect; camera.fov = dest.fov;
  camera.setViewOffset(dest.band.w, dest.band.h, 0, dest.shiftPx, dest.band.w, dest.band.h);
  camera.updateProjectionMatrix();
  if (instant) {
    viewTween = null;
    camera.position.copy(dest.pos);
    controls.target.copy(dest.target);
    camera.lookAt(dest.target);
    controls.update();
  } else {
    viewTween = {
      t0: clockNow, dur: 0.6,
      fromPos: camera.position.clone(), toPos: dest.pos.clone(),
      fromTarget: controls.target.clone(), toTarget: dest.target.clone()
    };
    controls.enabled = false;
  }
  userAdjusted = false;
}
function setView(name) {
  if (name !== 'overview' && name !== 'follow' && name !== 'top') return;
  applyView(name, false);
}
function getView() { return viewName; }

function resize() {
  if (!S.ok) return;
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  applyView(viewName, true);
}

function currentTokenWorld() {
  if (!state) return null;
  const p = state.players[state.cur];
  if (!p || p.bankrupt || state.phase === 'gameover') return null;
  const tok = tokenObjs[p.id];
  return tok ? tok.group.position : null;
}

/* ============================================================
   상태 동기화
   ============================================================ */
function syncState(s, opts) {
  if (!S.ok || !s) return;
  state = s;
  const instant = !!(opts && opts.instant);

  // 타일 소유 프레임
  for (let i = 0; i < T.length; i++) {
    const fm = frameMeshes[i];
    if (!fm) continue;
    const owner = s.owners[i];
    if (owner !== null && owner !== undefined) {
      const col = s.players[owner] ? s.players[owner].token.color : (D.TOKENS[owner % 4] && D.TOKENS[owner % 4].color) || '#d9a441';
      const tex = ownerFrameTex[col] || ownerFrameTex[D.TOKENS[0].color];
      if (fm.userData.col !== col) {
        fm.material.map = tex; fm.material.needsUpdate = true; fm.userData.col = col;
      }
      fm.visible = true;
    } else {
      fm.visible = false;
    }
  }

  // 건물
  syncBuildings(s, instant);

  // 토큰
  currentPid = (s.phase !== 'gameover' && s.players[s.cur] && !s.players[s.cur].bankrupt) ? s.players[s.cur].id : -1;
  for (const p of s.players) {
    const tok = tokenObjs[p.id];
    if (!tok) continue;
    const show = !p.bankrupt;
    tok.group.visible = show;
    if (show && !animatingPids.has(p.id)) placeToken(p.id, p.pos);
    tok.ring.visible = show && p.id === currentPid;
  }

  // 주사위
  if (s.lastDice && s.lastDice.length === 2 && !diceAnimating && !(diceShown[0] === s.lastDice[0] && diceShown[1] === s.lastDice[1])) {
    snapDice(s.lastDice[0], s.lastDice[1]);
  }

  // 우주여행 하이라이트
  const curP = s.players[s.cur];
  const humanSpace = s.phase === 'awaitSpace' && curP && !curP.isAI;
  for (let i = 0; i < 40; i++) {
    const hg = highlightGroups[i];
    if (!hg) continue;
    const valid = humanSpace && i !== 30 && (!curP || i !== curP.pos);
    hg.visible = !!valid;
  }
}
let diceAnimating = false;
// rollDice 중복 방지 래퍼
const _rollDice = rollDice;
rollDice = function (d1, d2, ms) {
  diceAnimating = true;
  return _rollDice(d1, d2, ms).then(() => { diceAnimating = false; });
};

/* ============================================================
   입력 (Raycaster) · 호버
   ============================================================ */
let pointerDown = null;
let lastPointerType = 'mouse';
function pickAt(clientX, clientY) {
  if (!S.ok) return -1;
  const rect = canvasEl.getBoundingClientRect();
  ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  scene.updateMatrixWorld();
  raycaster.setFromCamera(ndc, camera);
  const hits = raycaster.intersectObjects(pickMeshes, false);
  return hits.length ? hits[0].object.userData.idx : -1;
}
function onPointerDown(ev) {
  lastPointerType = ev.pointerType || 'mouse';
  pointerDown = { x: ev.clientX, y: ev.clientY, t: performance.now(), id: ev.pointerId };
}
function onPointerUp(ev) {
  if (!pointerDown || pointerDown.id !== ev.pointerId) return;
  const dx = ev.clientX - pointerDown.x, dy = ev.clientY - pointerDown.y;
  const dt = performance.now() - pointerDown.t;
  pointerDown = null;
  if (Math.hypot(dx, dy) > 8 || dt > 600) return;
  const idx = pickAt(ev.clientX, ev.clientY);
  if (idx >= 0 && typeof S.onTileTap === 'function') S.onTileTap(idx);
}
function onPointerMove(ev) {
  if (ev.buttons) {
    // 실제 드래그(회전)일 때만 사용자가 시점을 직접 바꾼 것으로 본다(탭은 제외)
    if (pointerDown && Math.hypot(ev.clientX - pointerDown.x, ev.clientY - pointerDown.y) > 6) userAdjusted = true;
    return;
  }
  if (ev.pointerType !== 'mouse') return;
  if (!active) return;
  const idx = pickAt(ev.clientX, ev.clientY);
  if (idx !== hoverIdx) {
    hoverIdx = idx;
    canvasEl.style.cursor = idx >= 0 ? 'pointer' : 'grab';
  }
}

/* ============================================================
   초기화 · 렌더 루프
   ============================================================ */
function addAnim(dur, update, done) {
  return new Promise(res => {
    anims.push({ t0: clockNow, dur: Math.max(0.001, dur), update, done: () => { if (done) done(); res(); } });
  });
}

function init(canvas) {
  if (S.ok) return true;
  canvasEl = canvas;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch (e) {
    S.error = e;
    return false;
  }
  try {
    const gl = renderer.getContext();
    if (!gl) { S.error = new Error('WebGL context unavailable'); return false; }
  } catch (e) { S.error = e; return false; }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0e0a07);
  scene.fog = new THREE.FogExp2(0x0e0a07, 0.0105);
  camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 220);
  camera.position.set(0, 16, 13);
  camera.lookAt(0, 0, 0);

  raycaster = new THREE.Raycaster();
  textures.window = makeWindowTexture();
  buildLights();
  buildFloor();
  buildBoard();
  buildGlobe();
  buildDice();
  buildTokens();
  buildBurstGeo();
  snapDice(1, 1);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.085;
  controls.rotateSpeed = 0.55;
  controls.zoomSpeed = 0.75;
  controls.enablePan = false;
  controls.minDistance = 5;
  controls.maxDistance = 70;
  controls.minPolarAngle = 0.008; // 탑뷰에서도 수직에 가깝게
  controls.maxPolarAngle = 1.30; // 보드 아래로 못 내려가게
  controls.target.set(0, 0.25, 0.05);
  controls.addEventListener('start', () => { if (viewTween) { viewTween = null; controls.enabled = true; } });
  controls.update();

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', () => { pointerDown = null; });
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerleave', () => { hoverIdx = -1; if (canvasEl) canvasEl.style.cursor = 'grab'; });

  window.addEventListener('resize', () => { if (S.ok) resize(); });
  window.addEventListener('orientationchange', () => setTimeout(() => { if (S.ok) resize(); }, 250));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) lastNow = performance.now() / 1000; });

  S.ok = true;
  lastNow = performance.now() / 1000;
  clockNow = lastNow;
  requestAnimationFrame(frame);
  applyView('overview', true);
  return true;
}

let lastRenderTime = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  if (!S.ok) return;
  const now = ts / 1000;
  const dt = Math.min(0.06, Math.max(0, now - lastNow));
  lastNow = now;
  clockNow = now;
  if (!active || document.hidden) return;

  // 애니메이션
  for (let i = anims.length - 1; i >= 0; i--) {
    const a = anims[i];
    const p = Math.max(0, Math.min(1, (now - a.t0) / a.dur));
    try { a.update(p); } catch (e) { /* ignore */ }
    if (p >= 1) { anims.splice(i, 1); a.done(); }
  }
  // 건물 팝
  for (let i = popAnims.length - 1; i >= 0; i--) {
    const a = popAnims[i];
    const p = Math.max(0, Math.min(1, (now - a.t0) / a.dur));
    if (a.kind === 'in') {
      const e = easeOutCubic(p);
      const s = Math.max(0.01, easeOutBack(p));
      a.obj.scale.set(s, s, s);
      a.obj.position.y = a.baseY - (1 - e) * 0.14;
    } else {
      a.obj.scale.setScalar(Math.max(0.01, 1 - p));
    }
    if (p >= 1) {
      if (a.kind === 'in') { a.obj.scale.setScalar(1); a.obj.position.y = a.baseY; }
      popAnims.splice(i, 1);
    }
  }
  // 착지 스쿼시
  for (let i = squashAnims.length - 1; i >= 0; i--) {
    const a = squashAnims[i];
    const p = Math.max(0, Math.min(1, (now - a.t0) / a.dur));
    const k = Math.sin(p * Math.PI);
    a.tok.group.scale.set(1 + 0.12 * k, 1 - 0.16 * k, 1 + 0.12 * k);
    if (p >= 1) { a.tok.group.scale.set(1, 1, 1); squashAnims.splice(i, 1); }
  }
  // 뷰 트윈
  if (viewTween) {
    const p = Math.max(0, Math.min(1, (now - viewTween.t0) / viewTween.dur));
    const e = easeInOutCubic(p);
    camera.position.lerpVectors(viewTween.fromPos, viewTween.toPos, e);
    const tg = new THREE.Vector3().lerpVectors(viewTween.fromTarget, viewTween.toTarget, e);
    controls.target.copy(tg);
    camera.lookAt(tg);
    if (p >= 1) {
      viewTween = null;
      controls.enabled = true;
      controls.update();
    }
  } else if (viewName === 'follow' && controls.enabled) {
    const tp = currentTokenWorld();
    if (tp) {
      // 1) 말 위치를 부드럽게 따라가고
      const k = Math.min(1, dt * 4.2);
      const dx = (tp.x - controls.target.x) * k;
      const dz = (tp.z - controls.target.z) * k;
      controls.target.x += dx; controls.target.z += dz;
      camera.position.x += dx; camera.position.z += dz;
      // 2) 사용자가 직접 회전하지 않았다면 말이 있는 바깥쪽에서 보도록 카메라 방위를 천천히 맞춘다
      if (!userAdjusted) {
        const rl = Math.hypot(controls.target.x, controls.target.z);
        if (rl > 0.5) {
          const rx = controls.target.x / rl, rz = controls.target.z / rl;
          const dir = new THREE.Vector3(rx * 0.63, 0.78, rz * 0.63).normalize();
          const dist = camera.position.distanceTo(controls.target);
          const desired = controls.target.clone().addScaledVector(dir, dist);
          camera.position.lerp(desired, Math.min(1, dt * 2.0));
          camera.lookAt(controls.target);
        }
      }
    }
  }

  // 지구본 · 링 회전
  if (globeMesh) globeMesh.rotation.y += dt * 0.22;
  if (ringA) { ringGroup.rotation.y -= dt * 0.14; }
  if (globeGroup && globeGroup.userData.stars) {
    globeGroup.userData.stars.forEach((st, k) => {
      st.rotation.y += dt * 1.2; st.rotation.x += dt * 0.8;
      st.position.y = 1.55 + Math.sin(now * 0.9 + k * 1.3) * 0.9;
    });
  }

  // 현재 플레이어 링 펄스
  for (let pid = 0; pid < tokenObjs.length; pid++) {
    const tok = tokenObjs[pid];
    if (tok && tok.ring.visible) {
      const k = 1 + Math.sin(now * 4.6) * 0.09;
      tok.ring.scale.set(k, k, 1);
    }
  }
  // 우주여행 하이라이트 펄스
  for (let i = 0; i < highlightGroups.length; i++) {
    const hg = highlightGroups[i];
    if (hg.visible) {
      const k = 1 + Math.sin(now * 5 + i * 0.7) * 0.08;
      hg.scale.set(k, 1, k);
      hg.rotation.y += dt * 0.6;
    }
  }

  if (!viewTween) controls.update();
  renderer.render(scene, camera);
  lastRenderTime = now;
}

/* ============================================================
   공개 API
   ============================================================ */
const S = {
  ok: false, error: null,
  init, resize, setActive(v) { active = !!v; if (active) lastNow = performance.now() / 1000; },
  syncState, rollDice, hopToken, flyToken, burst, setView, getView, getDiceUp,
  onTileTap: null,
  isActive() { return active; },
  tileScreenPoint(idx) {
    if (!S.ok) return null;
    const rect = canvasEl.getBoundingClientRect();
    const p = tileXZ(idx);
    const v = new THREE.Vector3(p.x, TILE_H + 0.01, p.z).project(camera);
    return { x: rect.left + (v.x * 0.5 + 0.5) * rect.width, y: rect.top + (1 - (v.y * 0.5 + 0.5)) * rect.height };
  },
  applyViewNow(name) { applyView(name || viewName, true); },
  debugInfo() {
    if (!S.ok) return { ok: false, error: String(S.error || 'not initialized') };
    let buildingsCount = 0;
    Object.keys(buildings).forEach(k => { if (buildings[k] && buildings[k].group) buildingsCount++; });
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      ok: true,
      webglVersion: gl.getParameter(gl.VERSION),
      rendererName: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      tiles: pickMeshes.length,
      buildings: buildingsCount,
      tokens: tokenObjs.filter(t => t.group.visible).length,
      diceUp: getDiceUp(),
      diceShown: diceShown.slice(),
      view: viewName,
      pixelRatio: renderer.getPixelRatio(),
      drawCalls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      camera: { x: +camera.position.x.toFixed(2), y: +camera.position.y.toFixed(2), z: +camera.position.z.toFixed(2) },
      target: { x: +controls.target.x.toFixed(2), y: +controls.target.y.toFixed(2), z: +controls.target.z.toFixed(2) },
      globeAngle: +globeMesh.rotation.y.toFixed(3),
      buildingList: Object.keys(buildings).map(k => ({ idx: +k, level: buildings[k].level, owner: buildings[k].owner })),
      highlights: highlightGroups.filter(h => h.visible).length
    };
  }
};

window.WM = window.WM || {};
WM.scene3d = S;

export default S;
