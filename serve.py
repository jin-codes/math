# 개발용 로컬 서버: 브라우저가 옛 JS/CSS를 캐시하지 않도록 no-store 헤더를 붙임
# 실행: python3 serve.py  → http://localhost:5178
import http.server
import os
import sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 5178
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "public")  # 사이트 파일 위치


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


class Server(http.server.ThreadingHTTPServer):
    # 기본 대기열(5)은 페이지가 스크립트 20개쯤을 한꺼번에 요청하면 넘쳐서 연결이 끊김
    request_queue_size = 64
    daemon_threads = True


if __name__ == "__main__":
    Server(("127.0.0.1", PORT), NoCacheHandler).serve_forever()
