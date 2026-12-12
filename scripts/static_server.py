#!/usr/bin/env python3
"""Static server with no-store headers so the studio always loads current JS."""
from __future__ import annotations

import http.server
import socketserver
import sys


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()


class Server(socketserver.TCPServer):
    allow_reuse_address = True


def main() -> None:
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8124
    with Server(("", port), Handler) as httpd:
        print(f"serving on {port} (no-store)")
        httpd.serve_forever()


if __name__ == "__main__":
    main()
