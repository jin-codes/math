// SAT 요령 탭: 여러 줄 식 입력, 공유 슬라이더, 표 회귀, 클릭해서 좌표 읽기(교점·절편·꼭짓점)
(function () {
  const $ = (s) => document.querySelector(s);
  const { parseLine, regress } = window.SatEngine;
  const fmt = window.Graph.fmt;
  const COLORS = ['#3e63dd', '#e5484d', '#30a46c', '#f76b15', '#8e4ec6', '#0090a8', '#c2298a', '#6b7280'];
  const graph = new window.Graph($('#sat-graph'));
  graph.options.points = false;

  const state = { rows: [], params: {}, pinned: new Set(), nextId: 1, trick: null };
  let pois = []; // 지금 화면의 클릭 가능한 점들

  const pt = (v) => { const r = Math.round(v * 1000) / 1000; return String(Object.is(r, -0) ? 0 : r).replace('-', '−'); };
  const scope = () => Object.fromEntries(Object.entries(state.params).map(([k, p]) => [k, p.value]));

  // ---------- 줄 만들기 ----------
  function nextColor() {
    const used = new Set(state.rows.map((r) => r.color));
    return COLORS.find((c) => !used.has(c)) || COLORS[state.rows.length % COLORS.length];
  }
  function addExpr(text = '') {
    const row = { id: state.nextId++, kind: 'expr', text, color: nextColor(), visible: true };
    parseRow(row);
    state.rows.push(row);
    return row;
  }
  function addTable(t = { xs: [0, 1, 2, '', ''], ys: [0, 1, 4, '', ''], fit: 'none' }) {
    const row = { id: state.nextId++, kind: 'table', xs: [...t.xs], ys: [...t.ys], fit: t.fit, color: nextColor(), visible: true };
    state.rows.push(row);
    return row;
  }
  function parseRow(row) {
    try { row.parsed = parseLine(row.text); row.err = null; }
    catch (e) { row.parsed = null; row.err = e.message; }
  }

  // 식에 나온 글자마다 슬라이더 준비
  function syncParams() {
    const need = new Set();
    for (const r of state.rows) if (r.kind === 'expr' && r.parsed) r.parsed.params.forEach((p) => need.add(p));
    for (const p of need) if (!state.params[p]) state.params[p] = { value: 1, min: -10, max: 10, step: 0.1 };
    for (const p of Object.keys(state.params)) if (!need.has(p)) delete state.params[p];
  }

  // ---------- 장면 계산 ----------
  function tableData(row) {
    const xs = [], ys = [];
    row.xs.forEach((x, i) => {
      const a = parseFloat(x), b = parseFloat(row.ys[i]);
      if (isFinite(a) && isFinite(b)) { xs.push(a); ys.push(b); }
    });
    return { xs, ys };
  }

  function build() {
    const sc = scope();
    const items = [], regions = [], implicits = [], points = [], curves = []; // curves: 클릭 점 계산용
    for (const row of state.rows) {
      row.reg = null;
      if (!row.visible) continue;
      if (row.kind === 'table') {
        const { xs, ys } = tableData(row);
        xs.forEach((x, i) => points.push({ x, y: ys[i], color: row.color }));
        if (row.fit !== 'none') {
          row.reg = regress(xs, ys, row.fit);
          if (row.reg && row.reg.fn) {
            const it = { color: row.color, fn: row.reg.fn, width: 2, dash: true };
            items.push(it); curves.push({ key: `${row.id}`, fn: row.reg.fn });
          }
        }
        continue;
      }
      const p = row.parsed;
      if (!p || row.err) continue;
      if (p.type === 'curve') {
        const fn = (x) => p.fn(x, sc);
        items.push({ color: row.color, fn, dash: p.op === '<' || p.op === '>' });
        if (p.op) regions.push({ fn, above: p.op === '>' || p.op === '≥', color: row.color });
        curves.push({ key: `${row.id}`, fn });
      } else if (p.type === 'sides') {
        const L = (x) => p.left(x, sc), R = (x) => p.right(x, sc);
        items.push({ color: row.color, fn: L }, { color: row.color, fn: R, width: 2, dash: true });
        curves.push({ key: `${row.id}L`, fn: L }, { key: `${row.id}R`, fn: R });
      } else if (p.type === 'implicit') {
        const asFn = p.asFn(sc);
        if (asFn) { items.push({ color: row.color, fn: asFn }); curves.push({ key: `${row.id}`, fn: asFn }); }
        else implicits.push({ F: (x, y) => p.F(x, y, sc), op: p.op, color: row.color });
      } else if (p.type === 'point') {
        points.push({ x: p.px(sc), y: p.py(sc), color: row.color, label: true });
      }
    }
    return { items, regions, implicits, points, curves };
  }

  // 클릭 가능한 점: 각 곡선의 절편·꼭짓점 + 곡선끼리의 교점
  function findPois(g, curves) {
    const out = [];
    for (const c of curves) {
      const kp = g.findKeyPoints(c.fn);
      const count = {};
      for (const p of kp) { count[p.kind] = (count[p.kind] || 0) + 1; out.push({ x: p.x, y: p.y, id: `${c.key}:${p.kind}:${count[p.kind]}` }); }
    }
    const [x0] = g.toWorld(0, 0), [x1] = g.toWorld(g.w, 0), N = 800, dx = (x1 - x0) / N;
    const jumpMax = g.h / g.view.scale;
    for (let i = 0; i < curves.length; i++) for (let j = i + 1; j < curves.length; j++) {
      const f = curves[i].fn, h = curves[j].fn, d = (x) => f(x) - h(x);
      let px = x0, pd = d(px), n = 0;
      for (let k = 1; k <= N; k++) {
        const x = x0 + k * dx, v = d(x);
        if (isFinite(pd) && isFinite(v) && Math.abs(v - pd) < jumpMax) {
          let root = null;
          if (v === 0) root = x;
          else if (pd * v < 0) {
            let a = px, b = x, fa = pd;
            for (let t = 0; t < 60; t++) { const m = (a + b) / 2, fm = d(m); if (fa * fm <= 0) b = m; else { a = m; fa = fm; } }
            root = (a + b) / 2;
          }
          if (root != null && isFinite(f(root))) out.push({ x: root, y: f(root), id: `${curves[i].key}|${curves[j].key}:${++n}`, cross: true });
        }
        px = x; pd = v;
      }
    }
    // 같은 자리 점 합치기 (교점 우선)
    const merged = [];
    for (const p of out.sort((a, b) => (b.cross ? 1 : 0) - (a.cross ? 1 : 0))) {
      if (!merged.some((q) => Math.abs(q.x - p.x) < 1e-6 && Math.abs(q.y - p.y) < 1e-6)) merged.push(p);
    }
    return merged;
  }

  // ---------- 그리기 ----------
  function fillRegion(g, r) {
    const ctx = g.ctx;
    ctx.fillStyle = r.color; ctx.globalAlpha = 0.12;
    for (let px = 0; px < g.w; px += 2) {
      const [x] = g.toWorld(px + 1, 0), y = r.fn(x);
      if (!isFinite(y)) continue;
      const py = Math.max(-10, Math.min(g.h + 10, g.toPx(0, y)[1]));
      if (r.above) ctx.fillRect(px, 0, 2, py); else ctx.fillRect(px, py, 2, g.h - py);
    }
    ctx.globalAlpha = 1;
  }

  // x, y가 섞인 식: 격자에서 값 계산 → 부등식은 칠하고, 경계는 마칭 스퀘어로 그림
  function drawImplicit(g, im) {
    const ctx = g.ctx, cs = 4;
    const nx = Math.ceil(g.w / cs) + 1, ny = Math.ceil(g.h / cs) + 1;
    const xs = Array.from({ length: nx }, (_, i) => g.toWorld(i * cs, 0)[0]);
    const ys = Array.from({ length: ny }, (_, j) => g.toWorld(0, j * cs)[1]);
    const V = new Float64Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[j * nx + i] = im.F(xs[i], ys[j]);
    const ok = (v) => (im.op === '<' ? v < 0 : im.op === '≤' ? v <= 0 : im.op === '>' ? v > 0 : v >= 0);
    if (im.op !== '=') {
      ctx.fillStyle = im.color; ctx.globalAlpha = 0.12;
      for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
        const avg = (V[j * nx + i] + V[j * nx + i + 1] + V[(j + 1) * nx + i] + V[(j + 1) * nx + i + 1]) / 4;
        if (isFinite(avg) && ok(avg)) ctx.fillRect(i * cs, j * cs, cs, cs);
      }
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = im.color; ctx.lineWidth = 2.5; ctx.setLineDash(im.op === '<' || im.op === '>' ? [7, 5] : []);
    ctx.beginPath();
    const lerp = (a, b) => a / (a - b);
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = V[j * nx + i], b = V[j * nx + i + 1], c = V[(j + 1) * nx + i + 1], d = V[(j + 1) * nx + i];
      if (![a, b, c, d].every(isFinite)) continue;
      const X = i * cs, Y = j * cs, e = [];
      if ((a > 0) !== (b > 0)) e.push([X + cs * lerp(a, b), Y]);
      if ((b > 0) !== (c > 0)) e.push([X + cs, Y + cs * lerp(b, c)]);
      if ((d > 0) !== (c > 0)) e.push([X + cs * lerp(d, c), Y + cs]);
      if ((a > 0) !== (d > 0)) e.push([X, Y + cs * lerp(a, d)]);
      for (let k = 0; k + 1 < e.length; k += 2) { ctx.moveTo(e[k][0], e[k][1]); ctx.lineTo(e[k + 1][0], e[k + 1][1]); }
    }
    ctx.stroke(); ctx.setLineDash([]);
  }

  function dot(g, x, y, color, label, hollow) {
    const ctx = g.ctx, [px, py] = g.toPx(x, y);
    ctx.beginPath(); ctx.arc(px, py, hollow ? 4.5 : 6, 0, Math.PI * 2);
    ctx.fillStyle = hollow ? '#fff' : color; ctx.fill();
    ctx.lineWidth = hollow ? 2 : 2; ctx.strokeStyle = hollow ? color : '#fff'; ctx.stroke();
    if (label) {
      ctx.font = '600 12px ui-sans-serif, system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      const w = ctx.measureText(label).width + 10;
      ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.strokeStyle = '#d9dce4'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.roundRect(px + 9, py - 22, w, 20, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1f2430'; ctx.fillText(label, px + 14, py - 12);
    }
  }

  let scene = null;
  function render() {
    scene = build();
    graph.items = scene.items.map((it) => ({ ...it, visible: true }));
    graph.overlay = (g) => {
      scene.regions.forEach((r) => fillRegion(g, r));
      scene.implicits.forEach((im) => drawImplicit(g, im));
      pois = findPois(g, scene.curves);
      for (const p of pois) {
        const on = state.pinned.has(p.id);
        dot(g, p.x, p.y, on ? '#1f2430' : '#9aa1ae', on ? `(${pt(p.x)}, ${pt(p.y)})` : '', !on);
      }
      for (const p of scene.points) if (isFinite(p.x) && isFinite(p.y)) dot(g, p.x, p.y, p.color, p.label ? `(${pt(p.x)}, ${pt(p.y)})` : '');
    };
    graph.draw();
    // 표의 회귀 결과 표시
    for (const row of state.rows) {
      if (row.kind !== 'table') continue;
      const el = document.querySelector(`.sat-row[data-id="${row.id}"] .reg`);
      if (!el) continue;
      el.innerHTML = row.fit === 'none' || !row.reg ? '' : row.reg.error ? `<span class="error">${row.reg.error}</span>`
        : `<span class="m">${row.reg.text}</span> &nbsp; r² = ${row.reg.r2.toFixed(3)}`;
    }
  }

  graph.onClick = (mx, my) => {
    let best = null, bd = 14;
    for (const p of pois) { const [px, py] = graph.toPx(p.x, p.y); const d = Math.hypot(px - mx, py - my); if (d < bd) { bd = d; best = p; } }
    if (best) { state.pinned.has(best.id) ? state.pinned.delete(best.id) : state.pinned.add(best.id); graph.draw(); }
  };

  // ---------- 사이드바 ----------
  function renderRows() {
    const box = $('#sat-rows');
    box.innerHTML = '';
    for (const row of state.rows) box.append(row.kind === 'table' ? tableCard(row) : exprCard(row));
    renderSliders();
  }

  function cardShell(row, title) {
    const card = document.createElement('div');
    card.className = 'card sat-row';
    card.dataset.id = row.id;
    const head = document.createElement('div');
    head.className = 'card-head';
    const dotBtn = document.createElement('button');
    dotBtn.className = 'dot' + (row.visible ? '' : ' off');
    dotBtn.style.setProperty('--c', row.color);
    dotBtn.title = row.visible ? 'Hide' : 'Show';
    dotBtn.addEventListener('click', () => { row.visible = !row.visible; dotBtn.classList.toggle('off', !row.visible); render(); });
    const del = document.createElement('button');
    del.className = 'icon-btn'; del.title = 'Delete'; del.innerHTML = '&times;';
    del.addEventListener('click', () => { state.rows = state.rows.filter((r) => r !== row); syncParams(); renderRows(); render(); });
    head.append(dotBtn);
    if (title) { const t = document.createElement('span'); t.className = 'row-title'; t.textContent = title; head.append(t); }
    card.append(head);
    return { card, head, del };
  }

  function exprCard(row) {
    const { card, head, del } = cardShell(row);
    const input = document.createElement('input');
    input.className = 'expr' + (row.err ? ' bad' : '');
    input.value = row.text; input.spellcheck = false;
    input.placeholder = 'e.g. y = 2x + 1,  x^2 + y^2 = 9,  (2, 5)';
    const err = document.createElement('div');
    err.className = 'error'; err.textContent = row.err || '';
    input.addEventListener('input', () => {
      row.text = input.value; parseRow(row);
      err.textContent = row.err || ''; input.classList.toggle('bad', !!row.err);
      const before = Object.keys(state.params).join();
      syncParams();
      if (Object.keys(state.params).join() !== before) renderSliders();
      render();
    });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const r = addExpr(''); renderRows(); render(); focusRow(r); } });
    head.append(input, del);
    card.append(err);
    return card;
  }

  function tableCard(row) {
    const { card, head, del } = cardShell(row, 'Table');
    head.append(del);
    const grid = document.createElement('div');
    grid.className = 'sat-table';
    grid.innerHTML = '<div class="th">x</div><div class="th">y</div>';
    row.xs.forEach((_, i) => {
      for (const key of ['xs', 'ys']) {
        const inp = document.createElement('input');
        inp.type = 'number'; inp.step = 'any'; inp.value = row[key][i];
        inp.addEventListener('input', () => { row[key][i] = inp.value; render(); });
        grid.append(inp);
      }
    });
    const addRowBtn = document.createElement('button');
    addRowBtn.className = 'btn small'; addRowBtn.textContent = '+ Row';
    addRowBtn.addEventListener('click', () => { row.xs.push(''); row.ys.push(''); renderRows(); render(); });
    const fits = document.createElement('div');
    fits.className = 'select-row fits';
    for (const [v, label] of [['none', 'No fit'], ['linear', 'Linear'], ['quadratic', 'Quadratic'], ['exponential', 'Exponential']]) {
      const b = document.createElement('button');
      b.className = 'chip' + (row.fit === v ? ' active' : ''); b.textContent = label;
      b.addEventListener('click', () => { row.fit = v; fits.querySelectorAll('button').forEach((x) => x.classList.toggle('active', x === b)); render(); });
      fits.append(b);
    }
    const reg = document.createElement('div');
    reg.className = 'reg';
    card.append(grid, addRowBtn, fits, reg);
    return card;
  }

  function focusRow(row) {
    const el = document.querySelector(`.sat-row[data-id="${row.id}"] .expr`);
    if (el) el.focus();
  }

  function renderSliders() {
    const box = $('#sat-sliders');
    box.innerHTML = '';
    const names = Object.keys(state.params).sort();
    box.hidden = !names.length;
    if (!names.length) return;
    box.innerHTML = '<h2>Sliders</h2>';
    for (const name of names) {
      const p = state.params[name];
      const row = document.createElement('div');
      row.className = 'param';
      row.innerHTML = `<span class="pname">${name}</span><input type="range" min="${p.min}" max="${p.max}" step="${p.step}" value="${p.value}"><input class="pval" type="number" step="${p.step}" value="${fmt(p.value)}">`;
      const [slider, num] = row.querySelectorAll('input');
      slider.addEventListener('input', () => { p.value = parseFloat(slider.value); num.value = fmt(p.value); render(); });
      num.addEventListener('change', () => {
        const v = parseFloat(num.value);
        if (isNaN(v)) { num.value = fmt(p.value); return; }
        p.value = v;
        if (v < p.min) { p.min = v; slider.min = v; }
        if (v > p.max) { p.max = v; slider.max = v; }
        slider.value = v; render();
      });
      box.append(row);
    }
  }

  // ---------- 요령 고르기 ----------
  function renderTricks() {
    const box = $('#sat-tricks');
    box.innerHTML = '';
    const groups = {};
    for (const t of window.SAT_TRICKS) (groups[t.group] = groups[t.group] || []).push(t);
    for (const [name, list] of Object.entries(groups)) {
      const g = document.createElement('div');
      g.className = 'preset-group';
      g.innerHTML = `<div class="grade">${name}</div><div class="chips"></div>`;
      for (const t of list) {
        const b = document.createElement('button');
        b.className = 'chip' + (t === state.trick ? ' active' : '');
        b.textContent = t.name;
        b.addEventListener('click', () => loadTrick(t));
        g.lastChild.append(b);
      }
      box.append(g);
    }
  }

  function loadTrick(t) {
    state.trick = t;
    state.rows = []; state.params = {}; state.pinned = new Set();
    for (const r of t.rows) typeof r === 'string' ? addExpr(r) : addTable(r.table);
    syncParams();
    for (const [k, v] of Object.entries(t.params || {})) if (state.params[k]) Object.assign(state.params[k], v);
    $('#sat-problem').innerHTML = `
      <div class="problem">${t.problem}</div>
      <ol class="steps">${t.steps.map((s) => `<li>${s}</li>`).join('')}</ol>
      <button class="btn" id="sat-show">Show answer</button>
      <div class="answer" id="sat-answer" hidden>${t.answer}</div>`;
    $('#sat-show').addEventListener('click', (e) => { const a = $('#sat-answer'); a.hidden = !a.hidden; e.target.textContent = a.hidden ? 'Show answer' : 'Hide answer'; });
    $('#sat-title').textContent = t.name;
    renderTricks();
    renderRows();
    graph.view = { ...t.view };
    render();
  }

  $('#sat-add-expr').addEventListener('click', () => { const r = addExpr(''); renderRows(); render(); focusRow(r); });
  $('#sat-add-table').addEventListener('click', () => { addTable(); renderRows(); render(); });

  // ---------- GeoGebra 파일로 내보내기 ----------
  // 식 줄 → 함수·방정식·부등식·점, 표 → 점 목록 + 회귀선(FitLine / FitPoly / FitExp)
  function geogebraDoc() {
    const sliders = Object.entries(state.params).map(([name, p]) => ({ name, value: p.value, min: p.min, max: p.max, step: p.step }));
    const nextName = window.GGB.namer(sliders.map((s) => s.name));
    const objects = [], skipped = [];
    for (const r of state.rows) {
      if (r.kind === 'expr') {
        if (!r.text.trim() || r.err) { if (r.text.trim()) skipped.push(r.text); continue; }
        try {
          const l = window.GGB.line(r.text);
          objects.push({ label: nextName(l.kind), exp: l.exp, kind: l.kind, color: r.color, hidden: !r.visible });
        } catch (_) { skipped.push(r.text); }
      } else if (r.kind === 'table') {
        const { xs, ys } = tableData(r);
        if (!xs.length) continue;
        const list = nextName('list');
        objects.push({ label: list, exp: `{${xs.map((x, i) => `(${x}, ${ys[i]})`).join(', ')}}`, kind: 'list', color: r.color, hidden: !r.visible });
        const fit = { linear: `FitLine(${list})`, quadratic: `FitPoly(${list}, 2)`, exponential: `FitExp(${list})` }[r.fit];
        if (fit) objects.push({ label: nextName('fit'), exp: fit, kind: 'fit', color: r.color, hidden: !r.visible });
      }
    }
    return { doc: { view: { ...graph.view, w: graph.w, h: graph.h }, sliders, objects }, skipped };
  }
  $('#sat-ggb').addEventListener('click', () => {
    const { doc, skipped } = geogebraDoc();
    window.GGB.download(doc, 'math-visualizer-sat.ggb');
    $('#sat-ggb-status').textContent = T('ggb.done', 'Saved {0} object(s). Open the file in GeoGebra.', doc.objects.length + doc.sliders.length)
      + (skipped.length ? ' ' + T('ggb.skipped', 'Skipped: {0}', skipped.join(', ')) : '');
  });
  window.SAT_GEOGEBRA = geogebraDoc; // 점검용
  $('#sat-zoom-in').addEventListener('click', () => graph.zoom(1.4));
  $('#sat-zoom-out').addEventListener('click', () => graph.zoom(1 / 1.4));
  $('#sat-zoom-reset').addEventListener('click', () => { graph.view = { ...(state.trick ? state.trick.view : { cx: 0, cy: 0, scale: 50 }) }; graph.draw(); });

  const readout = $('#sat-readout');
  graph.onHover = (info) => {
    if (!info) { readout.hidden = true; return; }
    readout.hidden = false;
    readout.innerHTML = (info.on ? `<span class="sw" style="background:${info.on.color}"></span>` : '') + `x = <b>${fmt(info.x)}</b>, y = <b>${fmt(info.y)}</b>`;
  };

  loadTrick(window.SAT_TRICKS[0]);
})();
