// 미적분 탭 화면: 장면 고르기, 함수 식 입력, 매개변수(자동 재생 포함), 설명 패널
(function () {
  const $ = (s) => document.querySelector(s);
  const graph = new window.Graph($('#calc-graph'));
  graph.options.points = false;
  const scenes = window.CALC_SCENES;
  const fmt = window.Graph.fmt;
  let scene = null, vals = {}, fn = null, exprErr = null;
  const sliders = {}; // 매개변수 id → { slider, num }
  let anim = null;    // { id, raf }

  function compile(expr) {
    try {
      const c = window.MathParser.compile(expr);
      if (c.params.length) throw new Error(T('err.onlyX', 'Only x is allowed here (found {0})', c.params.join(', ')));
      fn = (x) => c.fn(x, {});
      exprErr = null;
    } catch (e) { exprErr = e.message; }
  }

  function update() {
    $('#calc-err').textContent = exprErr || '';
    $('#calc-expr').classList.toggle('bad', !!exprErr);
    if (!fn) return;
    const res = scene.solve(vals, fn);
    graph.items = (res.items || []).map((it) => ({ ...it, visible: true }));
    graph.overlay = res.overlay || null;
    $('#calc-info').innerHTML = res.info;
    graph.draw();
  }

  function setVal(id, v) {
    vals[id] = v;
    const s = sliders[id];
    if (s) { s.slider.value = v; s.num.value = fmt(Math.round(v * 1000) / 1000); }
  }

  // ---------- 자동 재생 ----------
  function stopAnim() {
    if (!anim) return;
    cancelAnimationFrame(anim.raf);
    const s = sliders[anim.id];
    if (s) { s.play.classList.remove('on'); s.play.innerHTML = '▶'; }
    anim = null;
  }
  function startAnim(p) {
    stopAnim();
    const s = sliders[p.id];
    s.play.classList.add('on'); s.play.innerHTML = '❚❚';
    anim = { id: p.id, dir: 1, t: 0 };
    let last = performance.now();
    const step = (now) => {
      const dt = Math.min(0.25, (now - last) / 1000); last = now; // 프레임이 느려도 시간 기준으로 진행
      let v = vals[p.id], done = false;
      if (p.anim === 'shrink') { // 0을 향해 줄이기 (h → 0)
        if (Math.abs(v) < 0.003) v = (v >= 0 ? 1 : -1) * p.max * 0.8; // 이미 0 근처면 다시 멀리서 시작
        v *= Math.pow(0.35, dt);
        if (Math.abs(v) <= 0.002) { v = v >= 0 ? 0.001 : -0.001; done = true; }
      } else if (p.anim === 'grow') { // 정수 n 늘리기
        anim.t += dt;
        while (anim.t > 0.12 && !done) { anim.t -= 0.12; v = v >= p.max ? p.min : v + (v < 20 ? 1 : 4); if (v >= p.max) { v = p.max; done = true; } }
      } else { // sweep: 범위 안에서 왕복
        v += anim.dir * (p.max - p.min) * 0.18 * dt;
        if (v >= p.max) { v = p.max; anim.dir = -1; }
        if (v <= p.min) { v = p.min; anim.dir = 1; }
      }
      setVal(p.id, v);
      update();
      if (done) { stopAnim(); return; }
      anim.raf = requestAnimationFrame(step);
    };
    anim.raf = requestAnimationFrame(step);
  }

  // ---------- 사이드바 ----------
  function renderSceneList() {
    const box = $('#calc-scenes');
    box.innerHTML = '';
    const groups = {};
    for (const s of scenes) (groups[s.group] = groups[s.group] || []).push(s);
    for (const [grade, list] of Object.entries(groups)) {
      const g = document.createElement('div');
      g.className = 'preset-group';
      g.innerHTML = `<div class="grade">${grade}</div><div class="chips"></div>`;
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
    const box = $('#calc-controls');
    box.innerHTML = '';
    for (const k of Object.keys(sliders)) delete sliders[k];

    // 함수 예시
    const pre = document.createElement('div');
    pre.className = 'chips fn-presets';
    for (const fp of scene.fnPresets) {
      const b = document.createElement('button');
      b.className = 'chip small';
      b.innerHTML = `<span class="m">${fp.expr}</span>${fp.note ? ` <span class="note">${fp.note}</span>` : ''}`;
      b.addEventListener('click', () => {
        stopAnim();
        $('#calc-expr').value = fp.expr;
        compile(fp.expr);
        if (fp.a != null && 'a' in vals) setVal('a', fp.a);
        update();
      });
      pre.append(b);
    }
    box.append(pre);

    if (scene.select) {
      const row = document.createElement('div');
      row.className = 'select-row';
      for (const [v, text] of scene.select.options) {
        const b = document.createElement('button');
        b.className = 'chip' + (vals[scene.select.id] === v ? ' active' : '');
        b.textContent = text;
        b.addEventListener('click', () => {
          vals[scene.select.id] = v;
          row.querySelectorAll('button').forEach((x) => x.classList.toggle('active', x === b));
          update();
        });
        row.append(b);
      }
      box.append(row);
    }

    for (const p of scene.params) {
      const row = document.createElement('div');
      row.className = 'param';
      row.innerHTML = `<span class="pname">${p.label}</span><input type="range" min="${p.min}" max="${p.max}" step="${p.step}" value="${vals[p.id]}"><input class="pval" type="number" step="${p.step}" value="${fmt(vals[p.id])}">` +
        (p.anim ? `<button class="icon-btn play" title="${p.anim === 'shrink' ? T('anim.shrink', 'Send to 0') : p.anim === 'grow' ? T('anim.grow', 'Increase n') : T('animate', 'Animate')}">▶</button>` : '');
      const [slider, num] = row.querySelectorAll('input');
      const play = row.querySelector('.play');
      sliders[p.id] = { slider, num, play };
      slider.addEventListener('input', () => { stopAnim(); vals[p.id] = parseFloat(slider.value); num.value = fmt(vals[p.id]); update(); });
      num.addEventListener('change', () => {
        const v = parseFloat(num.value);
        if (isNaN(v)) { num.value = fmt(vals[p.id]); return; }
        stopAnim(); setVal(p.id, v); update();
      });
      if (play) play.addEventListener('click', () => (anim && anim.id === p.id ? stopAnim() : startAnim(p)));
      box.append(row);
    }

    for (const t of scene.toggles || []) {
      const label = document.createElement('label');
      label.className = 'toggle';
      label.innerHTML = `<input type="checkbox" ${vals[t.id] ? 'checked' : ''}> ${t.label}`;
      label.querySelector('input').addEventListener('change', (e) => { vals[t.id] = e.target.checked; update(); });
      box.append(label);
    }
  }

  function load(s) {
    stopAnim();
    scene = s;
    vals = {};
    for (const p of s.params) vals[p.id] = p.value;
    for (const t of s.toggles || []) vals[t.id] = t.value;
    if (s.select) vals[s.select.id] = s.select.value;
    $('#calc-title').textContent = s.name;
    $('#calc-expr').value = s.expr;
    compile(s.expr);
    renderSceneList();
    renderControls();
    graph.resetView();
    update();
  }

  $('#calc-expr').addEventListener('input', (e) => { compile(e.target.value); update(); });

  const readout = $('#calc-readout');
  graph.onHover = (info) => {
    if (!info) { readout.hidden = true; return; }
    readout.hidden = false;
    readout.innerHTML = (info.on ? `<span class="sw" style="background:${info.on.color}"></span>` : '') + `x = <b>${fmt(info.x)}</b>, y = <b>${fmt(info.y)}</b>`;
  };
  $('#calc-zoom-in').addEventListener('click', () => graph.zoom(1.4));
  $('#calc-zoom-out').addEventListener('click', () => graph.zoom(1 / 1.4));
  $('#calc-zoom-reset').addEventListener('click', () => graph.resetView());

  // 다른 탭으로 가면 재생 멈춤
  document.querySelectorAll('.tab[data-tab]').forEach((t) => t.addEventListener('click', () => { if (t.dataset.tab !== 'calc') stopAnim(); }));

  load(scenes[0]);
})();
