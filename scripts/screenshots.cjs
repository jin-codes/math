// 소개 페이지 그림(public/img/*.jpg, og.png)을 다시 찍는 스크립트
// 실행: npm run dev 로 서버를 켠 뒤  node scripts/screenshots.cjs [포트]
// 디자인(색·글꼴)을 바꾼 뒤 그림이 옛 모습으로 남지 않게 다시 돌린다.
const path = require('path');
const { chromium } = require('playwright');

const PORT = process.argv[2] || 5178;
const OUT = path.join(__dirname, '..', 'public', 'img');
const SHOTS = [
  // [파일 이름, 주소, 탭]
  ['func', '/app/', 'func'], ['alg', '/app/', 'alg'], ['geo', '/app/', 'geo'],
  ['eq', '/app/', 'eq'], ['calc', '/app/', 'calc'], ['sat', '/app/', 'sat'],
  ['ko-func', '/ko/app/', 'func'], ['ko-alg', '/ko/app/', 'alg'], ['ko-geo', '/ko/app/', 'geo'],
  ['ko-eq', '/ko/app/', 'eq'], ['ko-calc', '/ko/app/', 'calc'], ['ko-terms', '/ko/app/', 'terms'],
];

async function open(page, url, tab) {
  await page.goto(`http://localhost:${PORT}${url}`);
  await page.click(`.tab[data-tab="${tab}"]`);
  await page.waitForTimeout(500);
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 712 } });
  for (const [name, url, tab] of SHOTS) {
    await open(page, url, tab);
    await page.screenshot({ path: path.join(OUT, `${name}.jpg`), type: 'jpeg', quality: 88 });
    console.log(name);
  }
  // 공유 미리보기(og): 대수 탭, 사이드바를 제목 아래로 내려서 탭부터 보이게
  await page.setViewportSize({ width: 1200, height: 630 });
  await open(page, '/app/', 'alg');
  await page.evaluate(() => { document.querySelector('.sidebar').scrollTop = 48; });
  await page.screenshot({ path: path.join(OUT, 'og.png') });
  console.log('og');
  await browser.close();
})();
