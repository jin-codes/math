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
    'circle-eq': '(x − a)² + (y − b)² = r²  ⇔  x² + y² + Dx + Ey + F = 0',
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

  function load(s) {
    scene = s;
    vals = SceneUI.defaults(s);
    $('#eq-title').textContent = s.name;
    SceneUI.sceneList($('#eq-scenes'), scenes, scene, load);
    const form = document.createElement('p');
    form.className = 'hint';
    form.innerHTML = `${T('generalForm', 'General form')}: <span class="m">${FORMS[scene.id] || ''}</span>`;
    SceneUI.controls($('#eq-controls'), scene, vals, { onChange: update, prepend: form, snap: false });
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
