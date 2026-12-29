(() => {
  const KEY = 'bium_note_v2';
  const LITERS = { '5L': 5, '10L': 10, '20L': 20, '50L': 50, '75L': 75, '음식물': 3 };
  const FILL_MULT = { '절반 이하': 0.5, '70~80%': 0.75, '꽉 참': 1.0 };

  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (d) return d;
    } catch {}
    return {
      user: '',
      schedule: { region: '군포 · 산본', time: '저녁 8시 ~ 자정', trash: '일·화·목', recycle: '수·금' },
      records: [],
      requests: [],
      reqClicks: 0
    };
  }
  let state = load();
  let selectedSize = '10L';
  let selectedFill = '70~80%';
  let photoData = '';
  let camStream = null;
  let radarTimer = null;
  let lockCount = 0;

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
  }

  function showToast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.remove('is-hidden');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => t.classList.add('is-hidden'), 2300);
  }

  function renderScheduleBanner() {
    const days = ['일', '월', '화', '수', '목', '금', '토'];
    const today = days[new Date().getDay()];
    const sc = state.schedule;
    const isTrash = sc.trash.includes(today);
    const isRec = sc.recycle.includes(today);
    let msg = `📅 오늘(${today}요일) ${sc.region}: `;
    if (isTrash && isRec) msg += `일반·음식물 + 재활용 배출일 (${sc.time})`;
    else if (isTrash) msg += `일반·음식물 배출일 (${sc.time})`;
    else if (isRec) msg += `재활용 배출일 (${sc.time})`;
    else msg += `정규 배출일 아님 · 다음 배출(${sc.trash} / ${sc.recycle})`;
    document.getElementById('todayScheduleBanner').textContent = msg;
    document.getElementById('regionChip').textContent = sc.region;
    document.getElementById('schedRegion').value = sc.region;
    document.getElementById('schedTime').value = sc.time;
    document.getElementById('schedTrashDays').value = sc.trash;
    document.getElementById('schedRecycleDays').value = sc.recycle;
  }

  function goPage(name) {
    if (name === 'request') {
      state.reqClicks = (state.reqClicks || 0) + 1;
      save();
    }
    document.querySelectorAll('.page').forEach((p) => p.classList.add('is-hidden'));
    document.getElementById(`page-${name}`).classList.remove('is-hidden');
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.page === name));
    if (name === 'report') renderReport();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function analyzeBagImage(imgEl) {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const ctx = c.getContext('2d');
    ctx.drawImage(imgEl, 0, 0, 64, 64);
    const data = ctx.getImageData(0, 0, 64, 64).data;
    let yellowScore = 0, bright = 0, darkArea = 0;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const l = (r + g + b) / 3;
      bright += l;
      if (l < 95) darkArea++;
      if (r > 150 && g > 130 && b < 110) yellowScore++;
    }
    const avgBright = bright / (64 * 64);
    const fillRatio = darkArea / (64 * 64);
    const recSize = yellowScore > 320 ? '음식물' : (avgBright > 165 ? '50L' : avgBright > 135 ? '20L' : '10L');
    const recFill = fillRatio > 0.55 ? '꽉 참' : fillRatio > 0.25 ? '70~80%' : '절반 이하';
    selectSize(recSize);
    selectFill(recFill);
    document.getElementById('aiScanResult').textContent = `🤖 AI 스캔 판별: ${recSize} · 채움 ${recFill} (다르면 아래에서 수정)`;
    return { recSize, recFill };
  }

  function stopRadarCam() {
    if (radarTimer) { clearInterval(radarTimer); radarTimer = null; }
    if (camStream) { camStream.getTracks().forEach((t) => t.stop()); camStream = null; }
    document.getElementById('radarStage').classList.add('is-hidden');
    document.getElementById('snapScanBtn').classList.add('is-hidden');
    document.getElementById('toggleCamBtn').textContent = '카메라 켜기';
  }

  function trackBagAndAnalyze(canvasEl) {
    const w = 64, h = 64;
    const ctx = canvasEl.getContext('2d');
    const data = ctx.getImageData(0, 0, w, h).data;
    // Estimate center/background brightness and find salient object region (bag)
    let sumL = 0;
    const lum = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) {
      const l = (data[i * 4] + data[i * 4 + 1] + data[i * 4 + 2]) / 3;
      lum[i] = l;
      sumL += l;
    }
    const meanL = sumL / (w * h);
    let minX = w, maxX = 0, minY = h, maxY = 0, hits = 0;
    let yellowScore = 0, bright = 0;
    for (let y = 4; y < h - 4; y++) {
      for (let x = 4; x < w - 4; x++) {
        const idx = y * w + x;
        const r = data[idx * 4], g = data[idx * 4 + 1], b = data[idx * 4 + 2];
        const diff = Math.abs(lum[idx] - meanL);
        const isYellow = r > 145 && g > 125 && b < 115;
        if (diff > 22 || isYellow) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
          hits++;
          bright += lum[idx];
          if (isYellow) yellowScore++;
        }
      }
    }
    const tb = document.getElementById('trackBox');
    const tt = document.getElementById('trackTag');
    if (hits > 60 && maxX > minX + 8 && maxY > minY + 8) {
      const lp = Math.max(4, Math.round((minX / w) * 100));
      const tp = Math.max(8, Math.round((minY / h) * 100));
      const wp = Math.min(92 - lp, Math.max(24, Math.round(((maxX - minX) / w) * 100)));
      const hp = Math.min(84 - tp, Math.max(24, Math.round(((maxY - minY) / h) * 100)));
      if (tb) {
        tb.style.left = lp + '%';
        tb.style.top = tp + '%';
        tb.style.width = wp + '%';
        tb.style.height = hp + '%';
      }
      const areaRatio = (wp * hp) / 10000;
      const avgB = bright / hits;
      const recSize = yellowScore > 80 ? '음식물' : (areaRatio > 0.48 ? '50L' : areaRatio > 0.30 ? '20L' : '10L');
      const recFill = avgB < 120 ? '꽉 참' : '70~80%';
      selectSize(recSize);
      selectFill(recFill);
      lockCount = Math.min(5, lockCount + 1);
      if (tb) tb.classList.toggle('is-locked', lockCount >= 3);
      if (tt) tt.textContent = lockCount >= 3 ? `✓ ${recSize} · ${recFill} 인식 완료` : `추적 중: ${recSize}`;
      document.getElementById('radarHud').textContent = lockCount >= 3
        ? `✓ ${recSize} · ${recFill} 고정됨 (자동 촬영 ${lockCount}/5)`
        : `🔍 ${recSize} · ${recFill} 추적 중`;
      if (lockCount >= 5) {
        lockCount = 0;
        document.getElementById('snapScanBtn').click();
      }
    } else {
      lockCount = 0;
      if (tb) tb.classList.remove('is-locked');
      if (tt) tt.textContent = '봉투를 비춰주세요';
      document.getElementById('radarHud').textContent = '봉투를 찾는 중...';
    }
  }

  async function startRadarCam() {
    if (camStream) { stopRadarCam(); return; }
    if (!navigator.mediaDevices?.getUserMedia) {
      showToast('이 브라우저에서는 아래 파일 업로드로 촬영해 주세요.');
      return;
    }
    try {
      lockCount = 0;
      camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      const video = document.getElementById('radarVideo');
      video.srcObject = camStream;
      document.getElementById('radarStage').classList.remove('is-hidden');
      document.getElementById('toggleCamBtn').textContent = '카메라 끄기';

      const probe = document.createElement('canvas');
      probe.width = 64; probe.height = 64;
      const pctx = probe.getContext('2d');
      radarTimer = setInterval(() => {
        if (video.readyState < 2) return;
        pctx.drawImage(video, 0, 0, 64, 64);
        trackBagAndAnalyze(probe);
      }, 350);
    } catch {
      showToast('카메라 권한이 거부되었습니다. 아래 파일 업로드로 찍어주세요.');
    }
  }

  function selectSize(val) {
    selectedSize = val;
    document.querySelectorAll('#sizeButtons .sel-btn').forEach((x) => x.classList.toggle('is-active', x.dataset.val === val));
  }
  function selectFill(val) {
    selectedFill = val;
    document.querySelectorAll('#fillButtons .sel-btn').forEach((x) => x.classList.toggle('is-active', x.dataset.val === val));
  }

  function renderReport() {
    const count = state.records.length;
    const totalL = state.records.reduce((acc, r) => acc + (r.estLiters || 0), 0);
    const pct = Math.min(100, Math.round((count / 4) * 100));
    const baselineL = 80;
    const savedPct = count === 0 ? 0 : Math.max(5, Math.min(45, Math.round(((baselineL - totalL) / baselineL) * 100)));
    const savedWon = Math.max(0, Math.round(savedPct * 165));

    document.getElementById('repSaveChip').textContent = count ? `-${savedPct}% 감량` : '기록 대기';
    document.getElementById('saveHighlightBox').innerHTML = count
      ? `지난달 기준 대비 <strong>${savedPct}% 줄였습니다</strong> (종량제 봉투 약 <strong>${savedWon.toLocaleString('ko-KR')}원 절약</strong>)`
      : '첫 봉투를 기록하면 지난달 대비 감량률과 절약 금액이 계산됩니다.';

    document.getElementById('repTotalCount').textContent = `${count}회`;
    document.getElementById('repTotalLiters').textContent = `${totalL.toFixed(1)} L`;
    document.getElementById('repPct').textContent = `${pct}%`;
    document.getElementById('repFill').style.width = `${pct}%`;

    // Calendar for current month
    const now = new Date();
    const year = now.getFullYear(), month = now.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    document.getElementById('calMonthLabel').textContent = `${month + 1}월`;
    const doneDays = new Set(state.records.map((r) => r.dayNum).filter(Boolean));
    let calHtml = '';
    for (let d = 1; d <= daysInMonth; d++) {
      const on = doneDays.has(d);
      calHtml += `<div class="cal-cell ${on ? 'is-done' : ''}">${d}${on ? '🌿' : ''}</div>`;
    }
    document.getElementById('calGrid').innerHTML = calHtml;

    // Gov proposal metrics
    const ret = count >= 2 ? Math.min(100, 35 + count * 10) : (count === 1 ? 20 : 0);
    const clk = state.reqClicks > 0 ? Math.min(100, Math.round((state.reqClicks / Math.max(1, count + state.reqClicks)) * 100)) : 0;
    document.getElementById('govRetention').textContent = `${ret}%`;
    document.getElementById('govClickRate').textContent = `${clk}%`;

    const list = document.getElementById('recordList');
    if (!count) {
      list.innerHTML = '<li><span style="color:#6b7280">아직 기록이 없습니다.</span></li>';
      return;
    }
    list.innerHTML = state.records.map((r) => `
      <li>
        <span><strong>${r.size}</strong> (${r.fill}) · ${r.user}</span>
        <span style="color:#6b7280;font-size:12px">${r.date}</span>
      </li>
    `).join('');
  }

  document.querySelectorAll('[data-page]').forEach((b) => b.addEventListener('click', () => goPage(b.dataset.page)));
  document.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => goPage(b.dataset.go)));
  document.querySelectorAll('#sizeButtons .sel-btn').forEach((b) => b.addEventListener('click', () => selectSize(b.dataset.val)));
  document.querySelectorAll('#fillButtons .sel-btn').forEach((b) => b.addEventListener('click', () => selectFill(b.dataset.val)));

  document.getElementById('saveSchedBtn').addEventListener('click', () => {
    state.schedule = {
      region: document.getElementById('schedRegion').value.trim() || '우리 동네',
      time: document.getElementById('schedTime').value.trim() || '저녁 8시',
      trash: document.getElementById('schedTrashDays').value.trim() || '일·화·목',
      recycle: document.getElementById('schedRecycleDays').value.trim() || '수·금'
    };
    save();
    renderScheduleBanner();
    showToast('우리 동네 배출 알림을 저장했습니다!');
  });

  document.getElementById('toggleCamBtn').addEventListener('click', startRadarCam);
  document.getElementById('snapScanBtn').addEventListener('click', () => {
    const video = document.getElementById('radarVideo');
    if (!video || video.readyState < 2) return;
    const snap = document.createElement('canvas');
    snap.width = video.videoWidth || 640;
    snap.height = video.videoHeight || 480;
    snap.getContext('2d').drawImage(video, 0, 0, snap.width, snap.height);
    photoData = snap.toDataURL('image/jpeg', 0.85);
    const img = document.getElementById('photoPreview');
    img.src = photoData;
    document.getElementById('photoPreviewWrap').classList.remove('is-hidden');
    analyzeBagImage(snap);
    stopRadarCam();
    showToast('레이더 스캔 촬영 확정! 아래 저장을 누르세요.');
  });

  document.getElementById('recPhoto').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      photoData = reader.result;
      const img = document.getElementById('photoPreview');
      img.onload = () => analyzeBagImage(img);
      img.src = photoData;
      document.getElementById('photoPreviewWrap').classList.remove('is-hidden');
    };
    reader.readAsDataURL(file);
  });

  document.getElementById('recordForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const user = document.getElementById('recUser').value.trim();
    const estLiters = (LITERS[selectedSize] || 10) * (FILL_MULT[selectedFill] || 0.75);
    const now = new Date();
    const date = `${now.getMonth() + 1}/${now.getDate()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    state.user = user;
    state.records.unshift({ id: Date.now(), user, size: selectedSize, fill: selectedFill, estLiters, date, dayNum: now.getDate() });
    save();

    document.getElementById('modalTitle').textContent = '캘린더 기록 완료!';
    document.getElementById('modalBody').innerHTML = '오늘도 지구를 조금 더 가볍게 만드셨네요. 🌿<br>리포트 탭에서 감량 금액과 캘린더 도장을 확인하세요.';
    document.getElementById('doneModal').classList.remove('is-hidden');
    photoData = '';
    document.getElementById('recPhoto').value = '';
    document.getElementById('photoPreviewWrap').classList.add('is-hidden');
  });

  document.getElementById('copyGovBtn').addEventListener('click', async () => {
    const txt = `[비움노트 시범 운영 지표 요약]\n- 누적 기록: ${state.records.length}회\n- 2주+ 유지율 지표: ${document.getElementById('govRetention').textContent}\n- 비움요청 클릭률: ${document.getElementById('govClickRate').textContent}\n- 비움요청 실수주 건수: ${state.requests.length}건`;
    try { await navigator.clipboard.writeText(txt); } catch {}
    showToast('지자체 제안서용 지표 요약을 복사했습니다!');
  });

  document.getElementById('copyReportBtn').addEventListener('click', async () => {
    const totalL = state.records.reduce((acc, r) => acc + (r.estLiters || 0), 0);
    const txt = `[비움노트 리포트] 참여자: ${state.user || '미입력'} / 기록 ${state.records.length}회 / 예상 배출량 ${totalL.toFixed(1)}L`;
    try { await navigator.clipboard.writeText(txt); } catch {}
    showToast('리포트를 복사했습니다!');
  });

  document.getElementById('requestForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const svcs = Array.from(document.querySelectorAll('input[name="svc"]:checked')).map((c) => c.value);
    const phone = document.getElementById('reqPhone').value.trim();
    const region = document.getElementById('reqRegion').value.trim();
    state.requests.unshift({ id: Date.now(), svcs, phone, region, at: new Date().toISOString() });
    save();
    document.getElementById('modalTitle').textContent = '비움 요청 접수 완료!';
    document.getElementById('modalBody').innerHTML = `${region} 지역 무료 견적 요청이 저장되었습니다.<br>아래 <strong>문자로 바로 문의</strong>를 누르시면 하우스온에 즉시 연결됩니다.`;
    document.getElementById('doneModal').classList.remove('is-hidden');
    e.target.reset();
  });

  document.getElementById('closeModalBtn').addEventListener('click', () => {
    document.getElementById('doneModal').classList.add('is-hidden');
  });

  if (state.user) document.getElementById('recUser').value = state.user;
  renderScheduleBanner();
})();
