"""Serve the extracted Services assets at NeoCloud's app mount."""

from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import re
from threading import Lock, Thread
from urllib.parse import unquote, urlsplit

MOUNT = "/apps/services"


@contextmanager
def serve(public_dir, api):
    class Handler(SimpleHTTPRequestHandler):
        def translate_path(self, path):
            return super().translate_path(path.removeprefix(MOUNT))

        def log_message(self, *_):
            pass

        def dispatch(self):
            path = urlsplit(self.path).path
            if self.command == "GET" and path in (MOUNT, f"{MOUNT}/"):
                # The installed app serves both forms directly.
                self.path = f"{MOUNT}/index.html"
                return super().do_GET()
            if path.startswith(f"{MOUNT}/api/"):
                size = int(self.headers.get("Content-Length", "0"))
                data = json.loads(self.rfile.read(size)) if size else None
                status, result = api.reply(self.command, path.removeprefix(MOUNT), data, self.headers.get("Authorization"))
                body = json.dumps(result).encode("utf-8")
                self.send_response(status)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(body)))
                self.send_header("Cache-Control", "no-store")
                self.end_headers()
                try:
                    self.wfile.write(body)
                except (BrokenPipeError, ConnectionResetError):
                    pass
                return
            if self.command == "GET" and path.startswith(f"{MOUNT}/"):
                return super().do_GET()
            self.send_error(404)

        do_GET = do_POST = do_PUT = do_PATCH = do_DELETE = dispatch

    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=public_dir)) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield f"http://127.0.0.1:{server.server_port}{MOUNT}"
        finally:
            server.shutdown()
            thread.join()


CODE = "aB1c" * 16
WRONG_CODE = "b2" * 32
MANAGER_REASON = "The systemd manager has not booted."


def unit(name, description, *, active, sub, enabled, pid=0):
    return {
        "unit": name, "ok": True, "description": description, "load": "loaded",
        "active": active, "sub": sub, "enabled": enabled, "main_pid": pid,
    }


RUNNING = unit("svc2.service", "Background indexing", active="active", sub="running", enabled="enabled", pid=247)
STARTING = unit("svc10.service", "Boot monitor", active="activating", sub="start-pre", enabled="static")
STOPPED = unit("idle.service", "", active="inactive", sub="dead", enabled="disabled")
FAILED = unit("failed.service", "Scheduled reporting", active="failed", sub="failed", enabled="enabled")
UNREADABLE = {"unit": "gone.service", "ok": False, "load": "not-found", "error": "the unit is not-found"}


class ScopedServices:
    """Device-independent fixture for the qualified Services app API."""

    def __init__(self):
        self.lock = Lock()
        self.rows = [STARTING, UNREADABLE, RUNNING, STOPPED, FAILED]
        self.available = True
        self.requests = []
        self.access_status = 200

    def configure(self, *, available=True, rows=None, access_status=200):
        with self.lock:
            self.available = available
            self.access_status = access_status
            if rows is not None:
                self.rows = list(rows)

    def reply(self, method, path, authorization):
        authorized = authorization == f"Bearer {CODE}"
        with self.lock:
            self.requests.append((method, path, authorized))
            if (method, path) == ("GET", "/api/health"):
                return 200, {"status": "ok"}
            if not authorized or self.access_status == 401:
                return 401, {"error": "Enter the application access code.", "code": "unauthorized"}
            if self.access_status == 403:
                return 403, {"error": "Application access was refused.", "code": "forbidden"}
            if method != "GET":
                return 404, {"error": "Not found."}

            match = re.fullmatch(r"/api/services/([^/]+)", path)
            service = None
            if match:
                name = unquote(match[1])
                service = next((row for row in self.rows if row["unit"] == name), None)
                if service is None:
                    return 403, {"error": "service-not-approved"}
            elif path != "/api/services":
                return 404, {"error": "Not found."}

            if not self.available:
                return 503, {
                    "status": "unavailable", "code": "service-provider-unavailable",
                    "provider_error": "service-manager-unavailable", "error": MANAGER_REASON,
                }
            if service is not None:
                return 200, service
            return 200, {
                "manager": {"kind": "systemd", "available": True, "reason": None},
                "services": self.rows,
                "failed": sum(not row["ok"] for row in self.rows),
            }
