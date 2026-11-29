// 탭 공통 화면 부품: 장면 목록, 단계(모드) 버튼, 슬라이더(+숫자칸, ▶ 재생), 체크박스
// 대수·방정식·미적분·도형 탭이 같이 씀. 장면이 쓰는 필드:
//   group, name                        → 목록
//   select: { id, value, options }     → 버튼 줄. options = ['값', …] | [['값','글자'], …] | (vals) => 그중 하나
//   params: [{ id, label, min, max, step, value, show(vals), hint, anim: 'sweep'|'shrink'|'grow', color }]
//   toggles: [{ id, label, value, color }]
(function () {
  const fmt = (v) => window.Graph.fmt(Math.round(v * 1000) / 1000);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  // 장면 목록: group 으로 묶은 칩
  function sceneList(box, scenes, current, onPick) {
    box.innerHTML = '';
    const groups = {};
    for (const s of scenes) (groups[s.group] = groups[s.group] || []).push(s);
    for (const [name, list] of Object.entries(groups)) {
      const g = el('div', 'preset-group', `<div class="grade">${name}</div>`);
      const chips = el('div', 'chips');
      for (const s of list) {
        const b = el('button', 'chip' + (s === current ? ' active' : ''));
        b.textContent = s.name;
        b.setAttribute('aria-pressed', s === current);
        b.addEventListener('click', () => onPick(s));
        chips.append(b);
      }
      g.append(chips);
      box.append(g);
    }
  }

  // 장면의 처음 값
  function defaults(scene) {
    const vals = {};
    for (const p of scene.params || []) vals[p.id] = p.value;
    for (const t of scene.toggles || []) vals[t.id] = t.value;
    if (scene.select) vals[scene.select.id] = scene.select.value;
    return vals;
  }

  // 조작부 만들기. opts: { onChange(),
  //   clamp: 숫자칸 값을 범위 안으로 (기본: 범위를 넓혀 줌), snap: 눈금에 맞추기 (기본 true), prepend: 맨 앞 요소 }
  function controls(box, scene, vals, opts = {}) {
    const onChange = opts.onChange || (() => {});
    const inputs = {}; // id → { slider, num, play, p }
    let anim = null, selSig = '';
    box.innerHTML = '';
    if (opts.prepend) box.append(opts.prepend);

    // ---------- 단계(모드) 버튼 ----------
    const selRow = scene.select ? el('div', 'select-row') : null;
    const selOptions = () => {
      const o = typeof scene.select.options === 'function' ? scene.select.options(vals) : scene.select.options;
      return o.map((x) => (Array.isArray(x) ? x : [x, x]));
    };
    function renderSelect() {
      if (!selRow) return;
      const list = selOptions();
      selSig = JSON.stringify(list);
      if (!list.some(([v]) => v === vals[scene.select.id])) vals[scene.select.id] = list[list.length - 1][0];
      selRow.innerHTML = '';
      selRow.setAttribute('role', 'group');
      for (const [v, text] of list) {
        const b = el('button', 'chip' + (vals[scene.select.id] === v ? ' active' : ''));
        b.textContent = text;
        b.setAttribute('aria-pressed', vals[scene.select.id] === v);
        b.addEventListener('click', () => {
          stopAnim();
          vals[scene.select.id] = v;
          renderParams(); // 보이는 슬라이더가 모드에 따라 바뀔 수 있음
          renderSelect();
          onChange();
        });
        selRow.append(b);
      }
    }
    if (selRow) box.append(selRow);

    // ---------- 슬라이더 ----------
    const paramBox = el('div');
    box.append(paramBox);
    function setVal(id, v) {
      vals[id] = v;
      const i = inputs[id];
      if (i) { i.slider.value = v; i.num.value = fmt(v); }
    }
    function renderParams() {
      paramBox.innerHTML = '';
      for (const k in inputs) delete inputs[k];
      for (const p of scene.params || []) {
        if (p.show && !p.show(vals)) continue;
        const step = p.step || 1;
        const row = el('div', 'param');
        const animTitle = p.anim === 'shrink' ? T('anim.shrink', 'Send to 0') : p.anim === 'grow' ? T('anim.grow', 'Increase n') : T('animate', 'Animate');
        row.innerHTML = `<span class="pname">${p.label}</span>`
          + `<input type="range" min="${p.min}" max="${p.max}" step="${step}" value="${vals[p.id]}" aria-label="${p.label}">`
          + `<input class="pval" type="number" step="${step}" value="${fmt(vals[p.id])}" aria-label="${p.label}">`
          + (p.anim ? `<button class="icon-btn play" title="${animTitle}" aria-label="${animTitle}">▶</button>` : '');
        const [slider, num] = row.querySelectorAll('input');
        const play = row.querySelector('.play');
        inputs[p.id] = { slider, num, play, p };
        slider.addEventListener('input', () => { stopAnim(); vals[p.id] = parseFloat(slider.value); num.value = fmt(vals[p.id]); onChange(); });
        num.addEventListener('change', () => {
          let v = parseFloat(num.value);
          if (isNaN(v)) { num.value = fmt(vals[p.id]); return; }
          stopAnim();
          if (opts.snap !== false) v = Math.round((p.min + Math.round((v - p.min) / step) * step) * 1000) / 1000; // 눈금(짝수·0.5 등)에 맞추기
          if (opts.clamp) v = Math.min(p.max, Math.max(p.min, v));
          else { if (v < +slider.min) slider.min = v; if (v > +slider.max) slider.max = v; }
          setVal(p.id, v);
          onChange();
        });
        if (play) play.addEventListener('click', () => (anim && anim.id === p.id ? stopAnim() : startAnim(p)));
        paramBox.append(row);
        if (p.hint) paramBox.append(el('p', 'hint param-hint', p.hint));
      }
      for (const t of scene.toggles || []) {
        const label = el('label', 'toggle');
        const input = el('input');
        input.type = 'checkbox'; input.checked = !!vals[t.id];
        input.addEventListener('change', () => { vals[t.id] = input.checked; onChange(); });
        label.append(input);
        if (t.color) { const s = el('span', 'swatch'); s.style.background = t.color; label.append(s); }
        label.append(' ' + t.label);
        paramBox.append(label);
      }
    }

    // ---------- ▶ 자동 재생 ----------
    function stopAnim() {
      if (!anim) return;
      cancelAnimationFrame(anim.raf);
      const i = inputs[anim.id];
      if (i && i.play) { i.play.classList.remove('on'); i.play.innerHTML = '▶'; }
      anim = null;
    }
    function startAnim(p) {
      stopAnim();
      const i = inputs[p.id];
      i.play.classList.add('on'); i.play.innerHTML = '❚❚';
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
        onChange();
        if (done) { stopAnim(); return; }
        anim.raf = requestAnimationFrame(step);
      };
      anim.raf = requestAnimationFrame(step);
    }

    renderSelect();
    renderParams();
    return {
      set: setVal,          // 바깥(캔버스 드래그, 함수 예시 등)에서 값 바꾸기
      stopAnim,
      // 단계 버튼이 값에 따라 달라지는 장면: 그릴 때마다 불러서 필요하면 다시 만들기
      refreshSelect() { if (selRow && typeof scene.select.options === 'function' && selSig !== JSON.stringify(selOptions())) renderSelect(); },
    };
  }

  window.SceneUI = { sceneList, controls, defaults };
})();
