// 사이트 소유 확인 파일(네이버·구글)만 처리하는 아주 작은 Worker.
// Cloudflare 정적 파일 서비스는 주소에서 .html을 떼려고 /x.html → /x 로 307 이동시키는데,
// 확인 도구가 이동을 따라가지 않으면 인증에 실패해요. 그래서 이 파일들만 이동 없이 200으로 바로 돌려줘요.
// 나머지 모든 요청은 wrangler.jsonc 의 run_worker_first 규칙 때문에 이 코드를 거치지 않아요.
const VERIFY = /^\/(naver[0-9a-f]+|google[0-9a-f]+)\.html$/;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (VERIFY.test(url.pathname)) {
      // .html 을 뗀 주소로 정적 파일을 직접 가져와서 그대로 돌려주기
      const asset = await env.ASSETS.fetch(new URL(url.pathname.replace(/\.html$/, ''), url.origin));
      if (asset.ok) {
        return new Response(asset.body, {
          status: 200,
          headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=3600' },
        });
      }
    }
    return env.ASSETS.fetch(request);
  },
};
