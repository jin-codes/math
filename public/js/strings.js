// 화면 글자 번역 도우미: T('키', '영어 기본값', 끼워넣을 값...)
// 한국어 페이지는 이 파일보다 먼저 ko/strings.js 를 불러 window.STR 을 채움
window.T = function (key, fallback, ...args) {
  const d = window.STR || {};
  let s = Object.prototype.hasOwnProperty.call(d, key) ? d[key] : fallback;
  args.forEach((a, i) => { s = s.split(`{${i}}`).join(a); });
  return s;
};
