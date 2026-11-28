// 방정식 탭 화면: 장면 고르기, 계수 슬라이더, 풀이 패널, 그래프
(function () {
  const $ = (s) => document.querySelector(s);
  const graph = new window.Graph($('#eq-graph'));
  graph.options.points = false;
  const scenes = window.EQ_SCENES;
  const fmt = window.Graph.fmt;
  const FORMS = {
    linear: 'ax + b = cx + d',
    system: 'ax + by = c,  dx + ey = f',
    quadratic: 'ax² + bx + c = 0',
    'parabola-line': 'y = ax² + bx + c,  y = mx + n',
    inequality: T('form.ineq', 'ax² + bx + c (sign) 0'),
    'circle-line': '(x − a)² + (y − b)² = r²,  y = mx + n',
  };
  let scene = null, vals = {};

  function update() {
    $('#eq-equation').innerHTML = scene.equation(vals);
    const res = scene.solve(vals);
    graph.items = (res.items || []).map((it) => ({ ...it, visible: true }));
    graph.overlay = res.overlay || null;
    $('#eq-info').innerHTML = res.info;
    graph.draw();
  }

  function renderSceneList() {
    const box = $('#eq-scenes');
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
    const box = $('#eq-controls');
    box.innerHTML = `<p class="hint">${T('generalForm', 'General form')}: <span class="m">${FORMS[scene.id] || ''}</span></p>`;
    if (scene.select) {
      const row = document.createElement('div');
      row.className = 'select-row';
      for (const o of scene.select.options) {
        const b = document.createElement('button');
        b.className = 'chip' + (vals[scene.select.id] === o ? ' active' : '');
        b.textContent = o;
        b.addEventListener('click', () => {
          vals[scene.select.id] = o;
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
      row.innerHTML = `<span class="pname">${p.label}</span><input type="range" min="${p.min}" max="${p.max}" step="${p.step || 1}" value="${vals[p.id]}"><input class="pval" type="number" step="${p.step || 1}" value="${vals[p.id]}">`;
      const [slider, num] = row.querySelectorAll('input');
      slider.addEventListener('input', () => { vals[p.id] = parseFloat(slider.value); num.value = fmt(vals[p.id]); update(); });
      num.addEventListener('change', () => {
        const v = parseFloat(num.value);
        if (isNaN(v)) { num.value = fmt(vals[p.id]); return; }
        vals[p.id] = v;
        if (v < +slider.min) slider.min = v;
        if (v > +slider.max) slider.max = v;
        slider.value = v;
        update();
      });
      box.append(row);
    }
  }

  function load(s) {
    scene = s;
    vals = {};
    for (const p of s.params) vals[p.id] = p.value;
    if (s.select) vals[s.select.id] = s.select.value;
    $('#eq-title').textContent = s.name;
    renderSceneList();
    renderControls();
    graph.resetView();
    update();
  }

  const readout = $('#eq-readout');
  graph.onHover = (info) => {
    if (!info) { readout.hidden = true; return; }
    readout.hidden = false;
    readout.innerHTML = (info.on ? `<span class="sw" style="background:${info.on.color}"></span>` : '') + `x = <b>${fmt(info.x)}</b>, y = <b>${fmt(info.y)}</b>`;
  };
  $('#eq-zoom-in').addEventListener('click', () => graph.zoom(1.4));
  $('#eq-zoom-out').addEventListener('click', () => graph.zoom(1 / 1.4));
  $('#eq-zoom-reset').addEventListener('click', () => graph.resetView());

  load(scenes[0]);
})();
