// 도형 모듈 화면: 장면 고르기, 옵션 컨트롤, 설명 패널
(function () {
  const $ = (s) => document.querySelector(s);
  const board = new window.Board($('#geo'));
  const scenes = window.GEO_SCENES;
  let scene = null, opts = {};

  // 도형 장면의 controls(check / range)를 공통 조작부 형식으로
  const asControls = (s) => ({
    toggles: (s.controls || []).filter((c) => c.type === 'check'),
    params: (s.controls || []).filter((c) => c.type === 'range'),
  });

  let lastInfo = '';
  function load(s) {
    scene = s;
    const st = s.init();
    board.points = st.points;
    board.draggable = new Set(st.drag);
    board.snap = st.snap || 0;
    opts = Object.fromEntries((s.controls || []).map((c) => [c.id, c.value]));
    board.onDrag = (name, p, pts) => (s.constrain ? s.constrain(name, p, pts, opts) : p);
    board.render = (b) => {
      if (st.grid) b.grid(true); else b.grid(false);
      const html = s.draw(b, b.points, opts);
      if (html !== lastInfo) { $('#geo-info').innerHTML = html; lastInfo = html; }
    };
    $('#geo-title').textContent = s.name;
    SceneUI.sceneList($('#geo-scenes'), scenes, scene, load);
    SceneUI.controls($('#geo-controls'), asControls(s), opts, { onChange: () => board.draw(), clamp: true });
    board.draw();
  }

  $('#geo-reset').addEventListener('click', () => load(scene));
  load(scenes[0]);
})();
