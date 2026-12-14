from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import environ
from pathlib import Path


class ArtifactServer(ThreadingHTTPServer):
    # Native apps request many assets at once. The default backlog of 5 can
    # reset Chromium connections on macOS before handler threads accept them.
    request_queue_size = 128
    daemon_threads = True


artifact = Path(__file__).resolve().parents[2] / "out"
if not (artifact / "index.html").is_file() or not (artifact / "release.json").is_file():
    raise RuntimeError("Run yarn build first")
port = int(environ.get("LIFEOS_PORT", "4392"))
if not 1 <= port <= 65535:
    raise ValueError("Invalid LIFEOS_PORT")
handler = partial(SimpleHTTPRequestHandler, directory=str(artifact))
with ArtifactServer(("127.0.0.1", port), handler) as server:
    print(f"LifeOS: http://127.0.0.1:{port}", flush=True)
    server.serve_forever()
