// 대수 탭 화면: 캔버스 + 공통 조작부(SceneUI) + 설명 패널 (영어·한국어 공용)
(function () {
  const $ = (s) => document.querySelector(s);
  const canvas = $('#alg-canvas');
  const ctx = canvas.getContext('2d');
  const scenes = window.ALG_SCENES;
  let scene = null, vals = {}, ui = null, w = 0, h = 0, lastInfo = '';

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
    if (ui) ui.refreshSelect(); // 저울처럼 값에 따라 단계 수가 바뀌는 장면
    $('#alg-equation').innerHTML = scene.equation ? scene.equation(vals) : '';
    if (!w) { resize(); if (!w) return; }
    ctx.clearRect(0, 0, w, h);
    const html = scene.draw(ctx, w, h, vals);
    if (html !== lastInfo) { $('#alg-info').innerHTML = html; lastInfo = html; }
  }

  // 캔버스를 누르거나 끌면 장면이 정한 값(예: 시험 점 t)을 바꿔요
  let dragging = false;
  function pointer(e) {
    if (!scene || !scene.pointer) return;
    const r = canvas.getBoundingClientRect();
    const up = scene.pointer(e.clientX - r.left, e.clientY - r.top, w, h, vals);
    if (!up) return;
    for (const [id, v] of Object.entries(up)) ui.set(id, v);
    draw();
  }
  canvas.addEventListener('pointerdown', (e) => { if (!scene || !scene.pointer) return; dragging = true; canvas.setPointerCapture(e.pointerId); pointer(e); });
  canvas.addEventListener('pointermove', (e) => { if (dragging) pointer(e); });
  canvas.addEventListener('pointerup', () => { dragging = false; });
  canvas.addEventListener('pointercancel', () => { dragging = false; });

  function load(s) {
    scene = s;
    vals = SceneUI.defaults(s);
    $('#alg-title').textContent = s.name;
    canvas.style.cursor = s.pointer ? 'pointer' : '';
    canvas.style.touchAction = s.pointer ? 'none' : '';
    lastInfo = '';
    SceneUI.sceneList($('#alg-scenes'), scenes, scene, load);
    ui = SceneUI.controls($('#alg-controls'), scene, vals, { onChange: draw, clamp: true }); // 타일 개수라 범위·눈금 유지
    draw();
  }

  load(scenes[0]);
})();
