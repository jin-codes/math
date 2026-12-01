// 화면 구성과 상태 관리
(function () {
  const COLORS = ['#e5484d', '#3e63dd', '#30a46c', '#f76b15', '#8e4ec6', '#0090a8'];
  const fmt = window.Graph.fmt;
  const $ = (sel, el = document) => el.querySelector(sel);
  const h = (tag, attrs = {}, ...children) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') el.className = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'html') el.innerHTML = v;
      else el.setAttribute(k, v);
    }
    for (const c of children) if (c != null) el.append(c);
    return el;
  };

  const graph = new window.Graph($('#graph'));
  const state = { fns: [], selected: null, nextId: 1 };
  const playing = new Map(); // "fnId:param" → { dir, fo, p }
  const setters = new Map(); // "fnId:param" → 지금 화면에 있는 슬라이더의 set 함수 (다시 그려지면 교체)

  function makeFn(expr, preset) {
    const used = new Set(state.fns.map((f) => f.color));
    const color = COLORS.find((c) => !used.has(c)) || COLORS[state.fns.length % COLORS.length];
    const fnObj = { id: state.nextId++, expr, color, visible: true, presetId: preset ? preset.id : null, params: {}, ranges: {} };
    compileFn(fnObj, preset);
    return fnObj;
  }

  function compileFn(fo, preset) {
    if (!fo.expr.trim()) { // 빈 칸은 오류가 아니라 '아직 안 씀'
      fo.error = null; fo.compiled = null; fo.params = {}; fo.ranges = {};
      return;
    }
    try {
      const { params, fn } = window.MathParser.compile(fo.expr);
      fo.error = null;
      fo.compiled = fn;
      const old = fo.params;
      fo.params = {}; fo.ranges = {};
      for (const p of params) {
        const pr = preset && preset.params[p];
        fo.ranges[p] = pr ? [pr[0], pr[1]] : [-10, 10];
        fo.params[p] = p in old ? old[p] : pr ? pr[2] : 1;
      }
      // 식에는 없지만 장면이 쓰는 값 (예: 역함수에서 건너가는 점 t)
      for (const p of (preset && preset.extra) || []) {
        const pr = preset.params[p];
        fo.ranges[p] = [pr[0], pr[1]];
        fo.params[p] = p in old ? old[p] : pr[2];
      }
    } catch (err) {
      fo.error = err.message;
    }
  }

  function presetOf(fo) {
    const p = window.PRESETS.find((x) => x.id === fo.presetId);
    return p && p.expr === fo.expr ? p : null;
  }

  // ---------- 그래프 동기화 ----------
  function syncGraph() {
    graph.items = state.fns.filter((fo) => !fo.error && fo.compiled && fo.expr.trim()).map((fo) => {
      const preset = presetOf(fo);
      let lines = [];
      if (preset) { try { lines = preset.info(fo.params).lines || []; } catch (_) {} }
      return { color: fo.color, visible: fo.visible, fn: (x) => fo.compiled(x, fo.params), lines, label: fo.expr };
    });
    // 프리셋이 덧그리는 것 (예: 역함수의 y = x 대칭)
    const ovs = state.fns.filter((fo) => fo.visible && !fo.error && fo.compiled && presetOf(fo) && presetOf(fo).overlay)
      .map((fo) => (g, ctx) => presetOf(fo).overlay(g, ctx, fo.params, fo.color, (x) => fo.compiled(x, fo.params)));
    graph.overlay = ovs.length ? (g, ctx) => ovs.forEach((o) => o(g, ctx)) : null;
    graph.draw();
  }

  // ---------- 사이드바 ----------
  function renderPresets() {
    const box = $('#presets');
    box.innerHTML = '';
    const groups = {};
    for (const p of window.PRESETS) (groups[p.group] = groups[p.group] || []).push(p);
    for (const [grade, list] of Object.entries(groups)) {
      box.append(h('div', { class: 'preset-group' },
        h('div', { class: 'grade' }, grade),
        h('div', { class: 'chips' }, ...list.map((p) => h('button', {
          class: 'chip', title: p.expr,
          onclick: () => applyPreset(p),
        }, p.name)))));
    }
  }

  function applyPreset(p) {
    let fo = state.fns.find((f) => f.id === state.selected);
    if (!fo) { fo = makeFn(p.expr, p); state.fns.push(fo); }
    else { fo.expr = p.expr; fo.presetId = p.id; fo.params = {}; compileFn(fo, p); }
    state.selected = fo.id;
    stopAll(fo.id);
    renderList();
    syncGraph();
  }

  function renderList() {
    const list = $('#fn-list');
    list.innerHTML = '';
    for (const fo of state.fns) list.append(renderCard(fo));
  }

  function renderCard(fo) {
    const card = h('div', { class: 'card' + (fo.id === state.selected ? ' selected' : ''), 'data-id': fo.id });
    card.addEventListener('pointerdown', () => {
      if (state.selected !== fo.id) {
        state.selected = fo.id;
        document.querySelectorAll('.card').forEach((c) => c.classList.toggle('selected', +c.dataset.id === fo.id));
      }
    });

    const dot = h('button', {
      class: 'dot' + (fo.visible ? '' : ' off'), style: `--c:${fo.color}`, title: fo.visible ? T('hide', 'Hide') : T('show', 'Show'),
      onclick: () => { fo.visible = !fo.visible; dot.classList.toggle('off', !fo.visible); syncGraph(); },
    });
    const input = h('input', { class: 'expr', value: fo.expr, spellcheck: 'false', placeholder: T('fn.placeholder', 'e.g. 2x^2 - 3x + 1') });
    const err = h('div', { class: 'error' }, fo.error || '');
    const body = h('div', { class: 'card-body' });

    input.addEventListener('input', () => {
      fo.expr = input.value;
      compileFn(fo, presetOf(fo));
      err.textContent = fo.error || '';
      input.classList.toggle('bad', !!fo.error);
      fillBody(fo, body);
      syncGraph();
    });
    if (fo.error) input.classList.add('bad');

    const del = h('button', {
      class: 'icon-btn', title: T('delete', 'Delete'), html: '&times;',
      onclick: () => {
        stopAll(fo.id);
        state.fns = state.fns.filter((f) => f !== fo);
        if (state.selected === fo.id) state.selected = state.fns[0] ? state.fns[0].id : null;
        renderList(); syncGraph();
      },
    });

    card.append(h('div', { class: 'card-head' }, dot, h('span', { class: 'ylabel' }, 'y ='), input, del), err, body);
    fillBody(fo, body);
    return card;
  }

  function fillBody(fo, body) {
    body.innerHTML = '';
    if (fo.error) return;
    const preset = presetOf(fo);
    const infoBox = h('div', { class: 'info' });

    const updateInfo = () => {
      if (!preset) { infoBox.innerHTML = ''; infoBox.hidden = true; return; }
      infoBox.hidden = false;
      const inf = preset.info(fo.params);
      infoBox.innerHTML = `<div class="formula">${inf.formula}</div><ul>${inf.notes.filter(Boolean).map((n) => `<li>${n}</li>`).join('')}</ul>`;
    };

    for (const p of Object.keys(fo.params)) {
      const [min, max] = fo.ranges[p];
      const step = (max - min) / 200 >= 0.05 ? 0.1 : 0.01;
      const valIn = h('input', { class: 'pval', type: 'number', step: String(step), value: fmt(fo.params[p]) });
      const slider = h('input', { type: 'range', min: String(min), max: String(max), step: String(step), value: String(fo.params[p]) });
      const key = `${fo.id}:${p}`;
      const play = h('button', { class: 'icon-btn play' + (playing.has(key) ? ' on' : ''), title: T('animate', 'Animate'), html: playing.has(key) ? '❚❚' : '▶' });

      const set = (v, fromSlider) => {
        if (!(p in fo.params)) return;
        fo.params[p] = Math.round(v * 1000) / 1000;
        if (!fromSlider) slider.value = String(v);
        valIn.value = fmt(fo.params[p]);
        updateInfo();
        syncGraph();
      };
      setters.set(key, set);
      slider.addEventListener('input', () => set(parseFloat(slider.value), true));
      valIn.addEventListener('change', () => {
        const v = parseFloat(valIn.value);
        if (isNaN(v)) { valIn.value = fmt(fo.params[p]); return; }
        if (v < fo.ranges[p][0]) { fo.ranges[p][0] = v; slider.min = String(v); }
        if (v > fo.ranges[p][1]) { fo.ranges[p][1] = v; slider.max = String(v); }
        set(v);
      });
      play.addEventListener('click', () => {
        if (playing.has(key)) { playing.delete(key); play.classList.remove('on'); play.innerHTML = '▶'; }
        else { playing.set(key, { dir: 1, fo, p }); play.classList.add('on'); play.innerHTML = '❚❚'; tick(); }
      });

      body.append(h('div', { class: 'param' },
        h('span', { class: 'pname' }, p), slider, valIn, play));
    }
    body.append(infoBox);
    updateInfo();
  }

  // ---------- 매개변수 자동 재생 ----------
  let raf = null, last = 0;
  function tick() {
    if (raf) return;
    last = performance.now();
    const loop = (t) => {
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      if (!playing.size) { raf = null; return; }
      for (const [key, pl] of playing) {
        // 함수가 지워졌거나, 식이 바뀌어 매개변수가 사라졌으면 재생 중단
        if (!state.fns.includes(pl.fo) || !(pl.p in pl.fo.ranges) || !setters.has(key)) { playing.delete(key); continue; }
        const [min, max] = pl.fo.ranges[pl.p];
        let v = pl.fo.params[pl.p] + pl.dir * (max - min) * 0.25 * dt;
        if (v >= max) { v = max; pl.dir = -1; }
        if (v <= min) { v = min; pl.dir = 1; }
        setters.get(key)(v);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  }
  function stopAll(fnId) {
    for (const key of [...playing.keys()]) if (key.startsWith(fnId + ':')) playing.delete(key);
  }

  // ---------- 마우스 좌표 표시 ----------
  const readout = $('#readout');
  graph.onHover = (info) => {
    if (!info) { readout.hidden = true; return; }
    readout.hidden = false;
    let html = `x = <b>${fmt(info.x)}</b>, y = <b>${fmt(info.y)}</b>`;
    if (info.on) html = `<span class="sw" style="background:${info.on.color}"></span>` + html;
    if (info.slope != null && isFinite(info.slope)) html += `<br>${T('tangentSlope', 'Tangent slope')} = <b>${fmt(info.slope)}</b>`;
    readout.innerHTML = html;
  };

  // ---------- 버튼 ----------
  $('#add-fn').addEventListener('click', () => {
    const fo = makeFn('', null);
    state.fns.push(fo);
    state.selected = fo.id;
    renderList();
    const inputs = document.querySelectorAll('.card .expr');
    inputs[inputs.length - 1].focus();
  });
  $('#opt-points').addEventListener('change', (e) => { graph.options.points = e.target.checked; graph.draw(); });
  $('#opt-tangent').addEventListener('change', (e) => { graph.options.tangent = e.target.checked; graph.draw(); });

  // ---------- GeoGebra 파일로 내보내기 ----------
  // 함수마다 매개변수가 따로라서, 같은 글자(a)가 두 함수에 있으면 GeoGebra에서는 a, a_{2} 처럼 나눠요
  function geogebraDoc() {
    const sliders = [], objects = [], skipped = [];
    const used = new Set();
    const fns = state.fns.filter((fo) => fo.expr.trim() && !fo.error && fo.compiled);
    const renames = fns.map((fo) => {
      const rename = {};
      for (const p of Object.keys(fo.params)) {
        let name = p, k = 2;
        while (used.has(name)) name = `${p}_{${k++}}`;
        used.add(name); rename[p] = name;
        const [min, max] = fo.ranges[p];
        sliders.push({ name, value: fo.params[p], min, max, step: (max - min) / 200 >= 0.05 ? 0.1 : 0.01 });
      }
      return rename;
    });
    const nextName = window.GGB.namer(used);
    fns.forEach((fo, i) => {
      try {
        const l = window.GGB.line(fo.expr, renames[i]);
        objects.push({ label: nextName(l.kind), exp: l.exp, kind: l.kind, color: fo.color, hidden: !fo.visible });
      } catch (_) { skipped.push(fo.expr); }
    });
    return { doc: { view: { ...graph.view, w: graph.w, h: graph.h }, sliders, objects }, skipped };
  }
  $('#ggb-export').addEventListener('click', () => {
    const { doc, skipped } = geogebraDoc();
    window.GGB.download(doc, 'math-visualizer-functions.ggb');
    $('#ggb-status').textContent = T('ggb.done', 'Saved {0} object(s). Open the file in GeoGebra.', doc.objects.length + doc.sliders.length)
      + (skipped.length ? ' ' + T('ggb.skipped', 'Skipped: {0}', skipped.join(', ')) : '');
  });
  window.FN_GEOGEBRA = geogebraDoc; // 점검용
  $('#zoom-in').addEventListener('click', () => graph.zoom(1.4));
  $('#zoom-out').addEventListener('click', () => graph.zoom(1 / 1.4));
  $('#zoom-reset').addEventListener('click', () => graph.resetView());

  // ---------- 시작 ----------
  renderPresets();
  const first = window.PRESETS.find((p) => p.id === 'quad-vertex');
  const fo = makeFn(first.expr, first);
  state.fns.push(fo);
  state.selected = fo.id;
  renderList();
  syncGraph();
})();
