// 대수 탭 화면: 장면 고르기, 모드 선택, 슬라이더, 캔버스, 설명 패널 (영어·한국어 공용)
(function () {
  const $ = (s) => document.querySelector(s);
  const canvas = $('#alg-canvas');
  const ctx = canvas.getContext('2d');
  const scenes = window.ALG_SCENES;
  const fmt = window.Graph.fmt;
  let scene = null, vals = {}, w = 0, h = 0, lastInfo = '', selSig = '';
  const inputs = {}; // 파라미터 id → [슬라이더, 숫자칸] (캔버스에서 바꿀 때 맞춰 주려고)
  // 단계 버튼은 장면이 함수로 주면 값에 따라 달라져요 (예: 저울은 필요한 단계만)
  const selOptions = () => (typeof scene.select.options === 'function' ? scene.select.options(vals) : scene.select.options);

  function resize() {
    const r = canvas.parentElement.getBoundingClientRect();
    if (!r.width) return;
    const dpr = window.devicePixelRatio || 1;
    w = r.width; h = r.height;
    canvas.width = w * dpr; canvas.height = h * dpr;
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }
  new ResizeObserver(resize).observe(canvas.parentElement);

  function draw() {
    if (!scene) return;
    if (scene.select && typeof scene.select.options === 'function' && selSig !== JSON.stringify(selOptions())) renderSelect();
    $('#alg-equation').innerHTML = scene.equation ? scene.equation(vals) : '';
    if (!w) { resize(); if (!w) return; }
    ctx.clearRect(0, 0, w, h);
    const html = scene.draw(ctx, w, h, vals);
    if (html !== lastInfo) { $('#alg-info').innerHTML = html; lastInfo = html; }
  }

  function renderSceneList() {
    const box = $('#alg-scenes');
    box.innerHTML = '';
    const groups = {};
    for (const s of scenes) (groups[s.group] = groups[s.group] || []).push(s);
    for (const [name, list] of Object.entries(groups)) {
      const g = document.createElement('div');
      g.className = 'preset-group';
      g.innerHTML = `<div class="grade">${name}</div><div class="chips"></div>`;
      for (const s of list) {
        const b = document.createElement('button');
        b.className = 'chip' + (s === scene ? ' active' : '');
        b.textContent = s.name;
        b.addEventListener('click', () => load(s));
        g.lastChild.append(b);
      }
      box.append(g);
    }
  }

  function renderControls() {
    const box = $('#alg-controls');
    box.innerHTML = '';
    for (const k in inputs) delete inputs[k];
    if (scene.select) { const row = document.createElement('div'); row.className = 'select-row'; box.append(row); renderSelect(); }
    for (const p of scene.params) {
      if (p.show && !p.show(vals)) continue;
      const row = document.createElement('div');
      row.className = 'param';
      const step = p.step || 1;
      row.innerHTML = `<span class="pname">${p.label}</span><input type="range" min="${p.min}" max="${p.max}" step="${step}" value="${vals[p.id]}"><input class="pval" type="number" step="${step}" value="${fmt(vals[p.id])}">`;
      const [slider, num] = row.querySelectorAll('input');
      inputs[p.id] = [slider, num];
      slider.addEventListener('input', () => { vals[p.id] = parseFloat(slider.value); num.value = fmt(vals[p.id]); draw(); });
      num.addEventListener('change', () => {
        let v = parseFloat(num.value);
        if (isNaN(v)) { num.value = fmt(vals[p.id]); return; }
        v = Math.min(p.max, Math.max(p.min, p.min + Math.round((v - p.min) / step) * step)); // 범위 안, 눈금(짝수·0.5 등)에 맞추기
        v = Math.round(v * 1000) / 1000;
        vals[p.id] = v; slider.value = v; num.value = fmt(v); draw();
      });
      box.append(row);
      if (p.hint) { const hint = document.createElement('p'); hint.className = 'hint param-hint'; hint.textContent = p.hint; box.append(hint); }
    }
  }

  // 단계(모드) 버튼 줄만 다시 그리기: 슬라이더를 끄는 중에도 안전
  function renderSelect() {
    const row = $('#alg-controls .select-row');
    if (!row) return;
    const opts = selOptions();
    selSig = JSON.stringify(opts);
    if (!opts.some(([v]) => v === vals[scene.select.id])) vals[scene.select.id] = opts[opts.length - 1][0];
    row.innerHTML = '';
    for (const [v, text] of opts) {
      const b = document.createElement('button');
      b.className = 'chip' + (vals[scene.select.id] === v ? ' active' : '');
      b.textContent = text;
      b.addEventListener('click', () => { vals[scene.select.id] = v; renderControls(); draw(); });
      row.append(b);
    }
  }

  // 캔버스를 누르거나 끌면 장면이 정한 값(예: 시험 점 t)을 바꿔요
  let dragging = false;
  function pointer(e) {
    if (!scene || !scene.pointer) return;
    const r = canvas.getBoundingClientRect();
    const up = scene.pointer(e.clientX - r.left, e.clientY - r.top, w, h, vals);
    if (!up) return;
    for (const [id, v] of Object.entries(up)) {
      vals[id] = v;
      if (inputs[id]) { inputs[id][0].value = v; inputs[id][1].value = fmt(v); }
    }
    draw();
  }
  canvas.addEventListener('pointerdown', (e) => { if (!scene || !scene.pointer) return; dragging = true; canvas.setPointerCapture(e.pointerId); pointer(e); });
  canvas.addEventListener('pointermove', (e) => { if (dragging) pointer(e); });
  canvas.addEventListener('pointerup', () => { dragging = false; });
  canvas.addEventListener('pointercancel', () => { dragging = false; });

  function load(s) {
    scene = s;
    vals = {};
    for (const p of s.params) vals[p.id] = p.value;
    if (s.select) vals[s.select.id] = s.select.value;
    $('#alg-title').textContent = s.name;
    canvas.style.cursor = s.pointer ? 'pointer' : '';
    canvas.style.touchAction = s.pointer ? 'none' : '';
    lastInfo = '';
    renderSceneList();
    renderControls();
    draw();
  }

  load(scenes[0]);
})();
