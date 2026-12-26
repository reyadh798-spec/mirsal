# سيرفر مِرصاد الحي — mirsad.html على الجذر + بروكسي العقل المحلي ollama (/llm → :11434)
import http.server, socketserver, os, json, urllib.request

os.chdir('/home/user/mirsad')
OLLAMA = 'http://127.0.0.1:11434/api/chat'
MODEL = 'qwen2.5:0.5b'

class Handler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path in ('/', '/index.html', '/mirsad', '/mirsad.html'):
            self.path = '/mirsad.html'
        if self.path == '/llm':
            out = json.dumps({'ok': True, 'model': MODEL}).encode()
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Content-Length', str(len(out)))
            self.end_headers()
            self.wfile.write(out)
            return
        return super().do_GET()

    def do_POST(self):
        if self.path == '/llm':
            try:
                n = int(self.headers.get('Content-Length', 0) or 0)
                body = json.loads(self.rfile.read(n).decode() or '{}')
                msgs = body.get('messages') or []
                req = urllib.request.Request(
                    OLLAMA,
                    data=json.dumps({'model': MODEL, 'messages': msgs, 'stream': False}).encode(),
                    headers={'Content-Type': 'application/json'})
                j = json.loads(urllib.request.urlopen(req, timeout=180).read())
                content = (j.get('message') or {}).get('content', '')
            except Exception as e:
                content = ''
                self.log_message('llm error: %s', e)
            out = json.dumps({'content': content}, ensure_ascii=False).encode()
            self.send_response(200)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(out)))
            self.end_headers()
            self.wfile.write(out)
            return
        self.send_error(404)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

socketserver.TCPServer.allow_reuse_address = True
with socketserver.TCPServer(('0.0.0.0', 3000), Handler) as s:
    print('mirsad live on :3000 — /llm proxy to ollama (%s)' % MODEL)
    s.serve_forever()
