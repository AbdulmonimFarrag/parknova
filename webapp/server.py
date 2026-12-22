"""Local-only HTTP adapter. No third-party web framework is required."""
import argparse
import os
import hashlib
import json
import mimetypes
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import threading
import time
from urllib.parse import urlsplit, unquote, parse_qs
import webbrowser
import urllib.request

from scps import ParkingError, AdministrationSystem, require
from webapp.service import CampusService
from webapp.testing import TestJobs

ROOT = Path(__file__).resolve().parents[1]
STATIC = ROOT / 'webapp' / 'static'
PROJECT_ID = hashlib.sha256(str(ROOT).encode('utf-8')).hexdigest()[:16]


class CampusHTTPServer(ThreadingHTTPServer):
    # Several roles and the test-progress feed can poll at the same instant.
    request_queue_size = 64


def make_server(host='127.0.0.1', port=8765, data=None):
    service = CampusService(data or ROOT / '.web-data')
    jobs = TestJobs(service.root / 'test-runs')

    class Handler(BaseHTTPRequestHandler):
        server_version = 'SmartCampus/1.0'

        def log_message(self, fmt, *args):
            if args and str(args[1]) not in ('200', '304'):
                super().log_message(fmt, *args)

        def token(self):
            cookie = SimpleCookie()
            try:
                cookie.load(self.headers.get('Cookie', ''))
                return cookie['campus_session'].value if 'campus_session' in cookie else ''
            except Exception:
                return ''

        def response(self, code, body, mime='application/json; charset=utf-8', cookie=None, filename=None):
            if not isinstance(body, bytes):
                body = json.dumps(body, ensure_ascii=False).encode('utf-8')
            self.send_response(code)
            self.send_header('Content-Type', mime)
            self.send_header('Content-Length', str(len(body)))
            self.send_header('Cache-Control', 'no-store')
            self.send_header('X-Content-Type-Options', 'nosniff')
            self.send_header('Referrer-Policy', 'same-origin')
            self.send_header('X-Frame-Options', 'DENY')
            self.send_header('Content-Security-Policy', "default-src 'self'; script-src 'self' 'sha256-VQSRs6bxZvyoYAxEqSIRavjQoZbsoSOVpH5/qyTuGD8=' 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' blob:; font-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'")
            self.send_header('Permissions-Policy', 'camera=(self), microphone=()')
            if cookie:
                self.send_header('Set-Cookie', cookie)
            if filename:
                self.send_header('Content-Disposition', 'attachment; filename="' + filename + '"')
            self.end_headers()
            self.wfile.write(body)

        def verify_request(self):
            host_header = self.headers.get('Host', '')
            public = os.environ.get('RAILWAY_PUBLIC_DOMAIN')
            valid = {public} if public else {'127.0.0.1:' + str(self.server.server_port), 'localhost:' + str(self.server.server_port)}
            require(host_header in valid, 'Invalid local host.')
            # External links may open the public landing page.
            if self.command == 'GET' and urlsplit(self.path).path in ('/', '/index.html'):
                return
            origin = self.headers.get('Origin')
            require(not origin or origin == ('https://' if public else 'http://') + host_header, 'This action requires the same local website.')
            require(self.headers.get('Sec-Fetch-Site', '') not in ('cross-site',), 'Cross-site requests are not allowed.')

        def do_GET(self):
            try:
                self.verify_request()
                path = unquote(urlsplit(self.path).path)
                token = self.token()
                if path == '/api/state':
                    return self.response(200, service.snapshot(token))
                if path == '/api/health':
                    return self.response(200, {'status': 'ok', 'name': 'Smart Campus Parking', 'project': PROJECT_ID})
                if path == '/api/tests':
                    with service.lock:
                        user = service.actor(token)
                        latest = jobs.latest() if isinstance(user, AdministrationSystem) else None
                    return self.response(200, {'tests': jobs.items, 'latest': latest})
                if path.startswith('/api/tests/run/'):
                    service.actor(token, AdministrationSystem)
                    parts = path.strip('/').split('/')
                    job = jobs.get(parts[3])
                    if len(parts) == 4:
                        return self.response(200, job)
                    files = {'result.txt': 'text/plain; charset=utf-8', 'junit.xml': 'application/xml', 'summary.json': 'application/json', 'worker.log': 'text/plain; charset=utf-8'}
                    require(len(parts) == 5 and parts[4] in files, 'Unknown report.')
                    target = jobs.root / parts[3] / parts[4]
                    require(target.is_file(), 'This report is not ready yet.')
                    return self.response(200, target.read_bytes(), files[parts[4]], filename=parts[4])
                if path.startswith('/api/document/'):
                    _, _, _, kind, identity = path.split('/')
                    target = service.document(token, kind, identity)
                    return self.response(200, target.read_bytes(), mimetypes.guess_type(target.name)[0] or 'application/octet-stream')
                if path == '/api/qr':
                    state = service.snapshot(token)
                    payload = parse_qs(urlsplit(self.path).query).get('token', [''])[0]
                    allowed = [p['qr'] for p in state.get('permits', [])] + [g['qr'] for g in state.get('guests', [])] + [n['qr'] for n in state.get('notifications', [])]
                    require(payload and payload in allowed, 'QR was not found for this account.')
                    target = Path(service.system.qr_renderer.render(payload))
                    return self.response(200, target.read_bytes(), 'image/svg+xml')
                if path.startswith('/api/'):
                    return self.response(404, {'error': 'Endpoint was not found.'})
                relative = path.lstrip('/') or 'index.html'
                target = (STATIC / relative).resolve()
                if not target.is_relative_to(STATIC.resolve()) or not target.is_file():
                    return self.response(404, {'error': 'Page was not found.'})
                mime = 'application/wasm' if target.suffix == '.wasm' else mimetypes.guess_type(target.name)[0] or 'application/octet-stream'
                return self.response(200, target.read_bytes(), mime + ('; charset=utf-8' if target.suffix in ('.html', '.css', '.js') else ''))
            except (ParkingError, ValueError, KeyError, TypeError) as error:
                return self.response(400 if self.token() else 401, {'error': str(error)})
            except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
                pass
            except Exception:
                import traceback
                traceback.print_exc()
                return self.response(500, {'error': 'Could not complete this request. Please try again.'})

        def do_POST(self):
            try:
                self.verify_request()
                require(self.headers.get('Content-Type', '').startswith('application/json'), 'Send a JSON request.')
                length = int(self.headers.get('Content-Length', 0))
                require(0 < length <= 8 * 1024 * 1024, 'Request is too large or empty.')
                data = json.loads(self.rfile.read(length).decode('utf-8'))
                require(isinstance(data, dict), 'Enter valid form data.')
                path = urlsplit(self.path).path
                if path in ('/api/login', '/api/guest-register'):
                    token, result = service.login(data, path.endswith('guest-register'))
                    return self.response(200, result, cookie='campus_session=' + token + '; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age=43200')
                if path == '/api/logout':
                    service.logout(self.token())
                    return self.response(200, {'message': 'Signed out.'}, cookie='campus_session=; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age=0')
                if path == '/api/upload':
                    return self.response(200, service.upload(self.token(), data))
                if path == '/api/action':
                    return self.response(200, service.command(self.token(), data.get('action'), data.get('data', {})))
                if path == '/api/tests/run':
                    with service.lock:
                        service.actor(self.token(), AdministrationSystem)
                    return self.response(200, jobs.start(data.get('ids')))
                return self.response(404, {'error': 'Endpoint was not found.'})
            except (ParkingError, ValueError, KeyError, TypeError) as error:
                return self.response(400, {'error': str(error)})
            except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
                pass
            except Exception:
                import traceback
                traceback.print_exc()
                return self.response(500, {'error': 'Could not save this action. Your previous records were preserved.'})

    server = CampusHTTPServer((host, port), Handler)
    server.service, server.jobs = service, jobs
    return server


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=8765)
    parser.add_argument('--data', type=Path)
    parser.add_argument('--no-browser', action='store_true')
    parser.add_argument('--large-campus', action='store_true', help='Use the original 236-space campus layout.')
    args = parser.parse_args()
    if args.port and not args.data:
        url = 'http://127.0.0.1:' + str(args.port)
        try:
            with urllib.request.urlopen(url + '/api/health', timeout=1) as response:
                running = json.loads(response.read())
            if running.get('project') == PROJECT_ID:
                print('Smart Campus Parking is already running at ' + url, flush=True)
                if not args.no_browser:
                    webbrowser.open(url)
                return 0
        except (OSError, ValueError):
            pass
    try:
        server = make_server(host='0.0.0.0', port=args.port, data=args.data)
        if args.data is None or args.large_campus:
            server.service.restore_original_campus_size()
    except OSError as error:
        print('Could not open the local website. The port may already be in use.\n'
              'Close the other server or use: python run_website.py --port 8766\n' + str(error), flush=True)
        return 1
    url = 'http://127.0.0.1:' + str(server.server_port)
    print('\n' + '=' * 64 + '\n  SMART CAMPUS PARKING\n  ' + url + '\n' + '=' * 64, flush=True)
    print('  Keep this window open. Press Ctrl+C to stop.\n', flush=True)
    if not args.no_browser:
        webbrowser.open(url)
    stop = threading.Event()

    def maintenance():
        while not stop.wait(1):
            with server.service.lock:
                try:
                    server.service.maintain()
                except Exception:
                    import traceback
                    traceback.print_exc()

    threading.Thread(target=maintenance, daemon=True).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        stop.set()
        server.server_close()


if __name__ == '__main__':
    raise SystemExit(main())
