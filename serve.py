#!/usr/bin/env python3

import errno
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from time import time_ns
import webbrowser


HOST = "127.0.0.1"
PORT = 8000
PROJECT_DIR = Path(__file__).resolve().parent


class NoCacheHTTPRequestHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()


def main():
    handler = partial(NoCacheHTTPRequestHandler, directory=str(PROJECT_DIR))
    try:
        server = ThreadingHTTPServer((HOST, PORT), handler)
    except OSError as erreur:
        if erreur.errno != errno.EADDRINUSE:
            raise
        print(f"Le port {PORT} est déjà utilisé ; sélection d'un autre port.")
        server = ThreadingHTTPServer((HOST, 0), handler)

    url = f"http://{HOST}:{server.server_address[1]}/index.html?reload={time_ns()}"

    print(f"Dossier servi : {PROJECT_DIR}")
    print(f"Serveur local démarré : {url}")
    print("Appuyez sur Ctrl+C pour arrêter le serveur.")
    webbrowser.open(url)

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nArrêt du serveur.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()