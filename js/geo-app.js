// 도형 모듈 화면: 장면 고르기, 옵션 컨트롤, 설명 패널
(function () {
  const $ = (s) => document.querySelector(s);
  const board = new window.Board($('#geo'));
  const scenes = window.GEO_SCENES;
  let scene = null, opts = {};

  function renderSceneList() {
    const box = $('#geo-scenes');
    box.innerHTML = '';
    const groups = {};
    for (const s of scenes) (groups[s.grade] = groups[s.grade] || []).push(s);
    for (const [grade, list] of Object.entries(groups)) {
      const chips = document.createElement('div');
      chips.className = 'chips';
      for (const s of list) {
        const btn = document.createElement('button');
        btn.className = 'chip' + (scene === s ? ' active' : '');
        btn.textContent = s.name;
        btn.addEventListener('click', () => load(s));
        chips.append(btn);
      }
      const g = document.createElement('div');
      g.className = 'preset-group';
      g.innerHTML = `<div class="grade">${grade}</div>`;
      g.append(chips);
      box.append(g);
    }
  }

  function renderControls() {
    const box = $('#geo-controls');
    box.innerHTML = '';
    for (const c of scene.controls || []) {
      if (c.type === 'check') {
        const label = document.createElement('label');
        const input = document.createElement('input');
        input.type = 'checkbox'; input.checked = opts[c.id];
        input.addEventListener('change', () => { opts[c.id] = input.checked; board.draw(); });
        label.append(input);
        if (c.color) { const s = document.createElement('span'); s.className = 'swatch'; s.style.background = c.color; label.append(s); }
        label.append(c.label);
        box.append(label);
      } else if (c.type === 'range') {
        const row = document.createElement('div');
        row.className = 'ctrl-range';
        row.innerHTML = `<span><i>${c.label}</i></span><input type="range" min="${c.min}" max="${c.max}" step="${c.step}" value="${opts[c.id]}"><span class="v">${opts[c.id]}</span>`;
        const input = row.querySelector('input'), v = row.querySelector('.v');
        input.addEventListener('input', () => { opts[c.id] = parseFloat(input.value); v.textContent = input.value; board.draw(); });
        box.append(row);
      }
    }
  }

  let lastInfo = '';
  function load(s) {
    scene = s;
    const st = s.init();
    board.points = st.points;
    board.draggable = new Set(st.drag);
    board.snap = st.snap || 0;
    opts = {};
    for (const c of s.controls || []) opts[c.id] = c.value;
    board.onDrag = (name, p, pts) => (s.constrain ? s.constrain(name, p, pts, opts) : p);
    board.render = (b) => {
      if (st.grid) b.grid(true); else b.grid(false);
      const html = s.draw(b, b.points, opts);
      if (html !== lastInfo) { $('#geo-info').innerHTML = html; lastInfo = html; }
    };
    $('#geo-title').textContent = s.name;
    renderSceneList();
    renderControls();
    board.draw();
  }

  $('#geo-reset').addEventListener('click', () => load(scene));
  load(scenes[0]);
})();
