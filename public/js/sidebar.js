// 사이드바 너비 조절(경계선 끌기) + 접기/펴기. 설정은 localStorage에 기억
(function () {
  const side = document.querySelector('.sidebar');
  if (!side) return;
  const DEF = 360, MIN = 260;
  const max = () => Math.max(MIN, Math.min(720, Math.round(window.innerWidth * 0.6)));
  const clamp = (w) => Math.max(MIN, Math.min(max(), Math.round(w)));
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* 저장 못 해도 동작은 함 */ } },
  };

  // 경계선 손잡이(끌기·키보드) + 그 안의 접기 버튼
  const bar = document.createElement('div');
  bar.className = 'resizer';
  bar.setAttribute('role', 'separator');
  bar.setAttribute('aria-orientation', 'vertical');
  bar.tabIndex = 0;
  const btn = document.createElement('button');
  btn.className = 'side-toggle';
  btn.type = 'button';
  bar.appendChild(btn);
  side.after(bar);

  let width = clamp(+store.get('sidebarWidth') || DEF);
  let collapsed = store.get('sidebarCollapsed') === '1';

  function apply() {
    side.style.width = width + 'px';
    document.body.classList.toggle('side-collapsed', collapsed);
    side.inert = collapsed; // 접혔을 때 Tab 키가 안 보이는 칸으로 가지 않게
    bar.setAttribute('aria-label', T('side.resize', 'Resize sidebar. Arrow keys change the width, double-click resets.'));
    bar.setAttribute('aria-valuemin', MIN);
    bar.setAttribute('aria-valuemax', max());
    bar.setAttribute('aria-valuenow', collapsed ? 0 : width);
    const label = collapsed ? T('side.show', 'Show sidebar') : T('side.hide', 'Hide sidebar');
    btn.textContent = collapsed ? '›' : '‹';
    btn.title = label + ' (\\)';
    btn.setAttribute('aria-label', label);
    btn.setAttribute('aria-expanded', !collapsed);
  }
  function setWidth(w) { width = clamp(w); store.set('sidebarWidth', width); apply(); }
  function toggle() { collapsed = !collapsed; store.set('sidebarCollapsed', collapsed ? '1' : '0'); apply(); }

  btn.addEventListener('click', (e) => { e.stopPropagation(); toggle(); });
  btn.addEventListener('pointerdown', (e) => e.stopPropagation());

  // 끌어서 너비 바꾸기 (접힌 상태에서 끌면 다시 펴짐)
  bar.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    bar.setPointerCapture(e.pointerId);
    document.body.classList.add('resizing');
    const startX = e.clientX, startW = collapsed ? MIN : width;
    const move = (ev) => {
      const w = startW + ev.clientX - startX;
      if (collapsed && w > MIN / 2) { collapsed = false; store.set('sidebarCollapsed', '0'); }
      if (!collapsed) { width = clamp(w); apply(); }
    };
    const up = () => {
      bar.removeEventListener('pointermove', move);
      document.body.classList.remove('resizing');
      store.set('sidebarWidth', width);
    };
    bar.addEventListener('pointermove', move);
    bar.addEventListener('pointerup', up, { once: true });
    bar.addEventListener('pointercancel', up, { once: true });
  });
  bar.addEventListener('dblclick', (e) => { if (e.target === bar) { collapsed = false; store.set('sidebarCollapsed', '0'); setWidth(DEF); } });

  // 키보드: 손잡이에 초점이 있을 때 ←/→ (Shift = 크게), Home 기본값, Enter 접기
  bar.addEventListener('keydown', (e) => {
    if (e.target !== bar) return;
    const step = e.shiftKey ? 80 : 20;
    if (e.key === 'ArrowLeft') { e.preventDefault(); if (!collapsed) setWidth(width - step); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); if (collapsed) toggle(); else setWidth(width + step); }
    else if (e.key === 'Home') { e.preventDefault(); if (collapsed) toggle(); setWidth(DEF); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
  });

  // 어디서든 \ 키로 접기/펴기 (글자 입력 중일 때는 제외)
  document.addEventListener('keydown', (e) => {
    if (e.key !== '\\' || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    e.preventDefault();
    toggle();
  });

  window.addEventListener('resize', () => { const w = clamp(width); if (w !== width) { width = w; apply(); } });
  apply();
})();
