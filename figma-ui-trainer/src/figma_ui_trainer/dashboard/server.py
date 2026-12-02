"""Realtime training dashboard (stdlib only, no external assets).

    python -m figma_ui_trainer.dashboard [--port 8765]

Binds to 127.0.0.1 only. Routes: `/` page, `/api/state` JSON snapshot, `/events` Server-Sent Events
(snapshot every ~1.5 s). Reads <artifacts>/runs/curve/<size>/{status.json,final_eval.json},
<artifacts>/benchmarks/latency.json, benchmarks/reference_measurements.json and
data/processed/{subsets/subsets.json,build_report.json}.
"""

from __future__ import annotations

import argparse
import json
import os
import shutil
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from ..config import PROJECT_ROOT, Settings, get_settings

RUNS = ("4k", "10k", "20k")
STALE_S = 120
HERE = Path(__file__).resolve().parent


def _read_json(p: Path):
    try:
        return json.loads(p.read_text())
    except (OSError, ValueError):
        return None


def _alive(pid) -> bool:
    if not pid:
        return False
    try:
        os.kill(int(pid), 0)
        return True
    except (OSError, ValueError):
        return False


def collect_state(s: Settings | None = None) -> dict:
    s = s or get_settings()
    now = time.time()
    curve = s.artifacts_dir / "runs" / "curve"
    runs = []
    for size in RUNS:
        st = _read_json(curve / size / "status.json")
        fe = _read_json(curve / size / "final_eval.json")
        if st is None:
            st = {"name": f"lc_{size}", "state": "queued", "history": [], "epoch": 0, "epochs": None}
        else:
            if st.get("state") in ("running", "evaluating", "starting"):
                age = now - st.get("updated", 0)
                st["alive"] = _alive(st.get("pid"))
                if not st["alive"] or age > STALE_S:
                    st["state"] = "stalled"
                st["age_s"] = round(age, 1)
        runs.append({"size": size, "status": st, "final": fe})
    proc = s.data_processed_dir
    state = {
        "now": now,
        "runs": runs,
        "subsets": _read_json(proc / "subsets" / "subsets.json"),
        "build": None,
        "system": {"loadavg": list(os.getloadavg()), "cpus": os.cpu_count(),
                   "disk_free_gb": round(shutil.disk_usage(str(s.data_processed_dir if proc.exists() else Path("."))).free / 1e9, 1)},
    }
    state["benchmarks"] = {
        "latest": _read_json(s.artifacts_dir / "benchmarks" / "latency.json"),
        "reference": _read_json(PROJECT_ROOT / "benchmarks" / "reference_measurements.json"),
        "tokens": _read_json(s.artifacts_dir / "benchmarks" / "tokens.json")
        or _read_json(PROJECT_ROOT / "benchmarks" / "tokens_reference.json"),
    }
    br = _read_json(proc / "build_report.json")
    if br:
        state["build"] = {"splits": br.get("splits"), "groups": br.get("groups"), "crops": br.get("crops")}
    return state


class Handler(BaseHTTPRequestHandler):
    server_version = "ElementDash/1.0"
    protocol_version = "HTTP/1.1"

    def log_message(self, *a):  # quiet
        pass

    def _send(self, code: int, body: bytes, ctype: str):
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):  # noqa: N802
        path = self.path.split("?", 1)[0]
        if path in ("/", "/index.html"):
            self._send(200, (HERE / "index.html").read_bytes(), "text/html; charset=utf-8")
        elif path == "/api/state":
            self._send(200, json.dumps(collect_state()).encode(), "application/json")
        elif path == "/events":
            self.send_response(200)
            self.send_header("Content-Type", "text/event-stream")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Connection", "keep-alive")
            self.end_headers()
            try:
                while True:
                    self.wfile.write(b"data: " + json.dumps(collect_state()).encode() + b"\n\n")
                    self.wfile.flush()
                    time.sleep(1.5)
            except (BrokenPipeError, ConnectionResetError, OSError):
                return
        else:
            self._send(404, b"not found", "text/plain")


def make_server(port: int = 8765) -> ThreadingHTTPServer:
    srv = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    srv.daemon_threads = True
    return srv


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=8765)
    a = ap.parse_args()
    srv = make_server(a.port)
    print(f"dashboard on http://127.0.0.1:{srv.server_address[1]}  (Ctrl-C to stop)")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
