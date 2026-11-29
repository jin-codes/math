// 미적분 탭 화면: 장면 고르기, 함수 식 입력, 매개변수(자동 재생 포함), 설명 패널
(function () {
  const $ = (s) => document.querySelector(s);
  const graph = new window.Graph($('#calc-graph'));
  graph.options.points = false;
  const scenes = window.CALC_SCENES;
  const fmt = window.Graph.fmt;
  let scene = null, vals = {}, fn = null, exprErr = null;
  let ui = null;      // SceneUI.controls 가 돌려준 조작 손잡이 (값 바꾸기, 재생 멈춤)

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

  // 함수 예시 버튼 줄 (조작부 맨 앞)
  function fnPresetRow() {
    const pre = document.createElement('div');
    pre.className = 'chips fn-presets';
    for (const fp of scene.fnPresets) {
      const b = document.createElement('button');
      b.className = 'chip small';
      b.innerHTML = `<span class="m">${fp.expr}</span>${fp.note ? ` <span class="note">${fp.note}</span>` : ''}`;
      b.addEventListener('click', () => {
        ui.stopAnim();
        $('#calc-expr').value = fp.expr;
        compile(fp.expr);
        if (fp.a != null && 'a' in vals) ui.set('a', fp.a);
        update();
      });
      pre.append(b);
    }
    return pre;
  }

  function load(s) {
    if (ui) ui.stopAnim();
    scene = s;
    vals = SceneUI.defaults(s);
    $('#calc-title').textContent = s.name;
    $('#calc-expr').value = s.expr;
    compile(s.expr);
    SceneUI.sceneList($('#calc-scenes'), scenes, scene, load);
    ui = SceneUI.controls($('#calc-controls'), scene, vals, { onChange: update, prepend: fnPresetRow(), snap: false });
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
  document.querySelectorAll('.tab[data-tab]').forEach((t) => t.addEventListener('click', () => { if (t.dataset.tab !== 'calc' && ui) ui.stopAnim(); }));

  load(scenes[0]);
})();
