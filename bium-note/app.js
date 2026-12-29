(() => {
  const KEY = 'bium_note_v1';
  const LITERS = { '5L': 5, '10L': 10, '20L': 20, '50L': 50, '음식물': 3 };
  const FILL_MULT = { '절반 이하': 0.5, '70~80%': 0.75, '꽉 참': 1.0 };

  function load() {
    try {
      return JSON.parse(localStorage.getItem(KEY) || 'null') || { user: '', records: [], requests: [] };
    } catch { return { user: '', records: [], requests: [] }; }
  }
  let state = load();
  let selectedSize = '10L';
  let selectedFill = '70~80%';
  let photoData = '';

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

  function goPage(name) {
    document.querySelectorAll('.page').forEach((p) => p.classList.add('is-hidden'));
    document.getElementById(`page-${name}`).classList.remove('is-hidden');
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.page === name));
    if (name === 'report') renderReport();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderReport() {
    const count = state.records.length;
    const totalL = state.records.reduce((acc, r) => acc + (r.estLiters || 0), 0);
    const pct = Math.min(100, Math.round((count / 4) * 100));

    document.getElementById('repCountChip').textContent = `${count}회 기록`;
    document.getElementById('repTotalCount').textContent = `${count}회`;
    document.getElementById('repTotalLiters').textContent = `${totalL.toFixed(1)} L`;
    document.getElementById('repPct').textContent = `${pct}%`;
    document.getElementById('repFill').style.width = `${pct}%`;

    const list = document.getElementById('recordList');
    if (!count) {
      list.innerHTML = '<li><span style="color:#6b7280">아직 기록이 없습니다. 오늘 봉투를 찍어 보세요!</span></li>';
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

  document.querySelectorAll('#sizeButtons .sel-btn').forEach((b) => {
    b.addEventListener('click', () => {
      selectedSize = b.dataset.val;
      document.querySelectorAll('#sizeButtons .sel-btn').forEach((x) => x.classList.toggle('is-active', x === b));
    });
  });

  document.querySelectorAll('#fillButtons .sel-btn').forEach((b) => {
    b.addEventListener('click', () => {
      selectedFill = b.dataset.val;
      document.querySelectorAll('#fillButtons .sel-btn').forEach((x) => x.classList.toggle('is-active', x === b));
    });
  });

  document.getElementById('recPhoto').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      photoData = reader.result;
      document.getElementById('photoPreview').src = photoData;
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
    state.records.unshift({ id: Date.now(), user, size: selectedSize, fill: selectedFill, estLiters, date, hasPhoto: Boolean(photoData) });
    save();

    document.getElementById('modalTitle').textContent = '기록되었습니다!';
    document.getElementById('modalBody').innerHTML = '오늘도 지구를 조금 더 가볍게 만드셨네요. 🌿<br>(4주 챌린지 완주까지 꾸준히 올려주세요!)';
    document.getElementById('doneModal').classList.remove('is-hidden');
    photoData = '';
    document.getElementById('recPhoto').value = '';
    document.getElementById('photoPreviewWrap').classList.add('is-hidden');
  });

  document.getElementById('copyReportBtn').addEventListener('click', async () => {
    const count = state.records.length;
    const totalL = state.records.reduce((acc, r) => acc + (r.estLiters || 0), 0);
    const txt = `[비움노트 리포트]\n참여자: ${state.user || '미입력'}\n누적 기록: ${count}회\n예상 배출량: ${totalL.toFixed(1)}L`;
    try { await navigator.clipboard.writeText(txt); } catch {}
    showToast('리포트 문자를 복사했습니다!');
  });

  document.getElementById('requestForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const svcs = Array.from(document.querySelectorAll('input[name="svc"]:checked')).map((c) => c.value);
    const phone = document.getElementById('reqPhone').value.trim();
    const region = document.getElementById('reqRegion').value.trim();
    state.requests.unshift({ id: Date.now(), svcs, phone, region, at: new Date().toISOString() });
    save();

    document.getElementById('modalTitle').textContent = '비움 요청 접수 완료!';
    document.getElementById('modalBody').innerHTML = `${region} 지역 무료 견적 요청이 저장되었습니다.<br>아래 <strong>문자 문의</strong>를 누르시면 하우스온 담당자에게 바로 연결됩니다.`;
    document.getElementById('doneModal').classList.remove('is-hidden');
    e.target.reset();
  });

  document.getElementById('closeModalBtn').addEventListener('click', () => {
    document.getElementById('doneModal').classList.add('is-hidden');
  });

  if (state.user) document.getElementById('recUser').value = state.user;
})();
