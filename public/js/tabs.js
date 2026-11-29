// 상단 탭으로 모듈(함수/도형 …) 전환. 주소 끝 #geo 처럼 기억해 둠
(function () {
  const tabs = document.querySelectorAll('.tab[data-tab]');
  function show(name) {
    tabs.forEach((t) => { t.classList.toggle('active', t.dataset.tab === name); t.setAttribute('aria-pressed', t.dataset.tab === name); }); // 화면 낭독기: 지금 탭
    document.querySelectorAll('[data-module]').forEach((el) => { el.hidden = el.dataset.module !== name; });
    history.replaceState(null, '', '#' + name);
  }
  tabs.forEach((t) => t.addEventListener('click', () => show(t.dataset.tab)));
  const initial = location.hash.slice(1);
  show([...tabs].some((t) => t.dataset.tab === initial) ? initial : 'func');
})();
