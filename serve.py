#!/usr/bin/env python3

import errno
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser


HOST = "127.0.0.1"
PORT = 8000
PROJECT_DIR = Path(__file__).resolve().parent


def main():
    handler = partial(SimpleHTTPRequestHandler, directory=str(PROJECT_DIR))
    try:
        server = ThreadingHTTPServer((HOST, PORT), handler)
    except OSError as erreur:
        if erreur.errno != errno.EADDRINUSE:
            raise
        server = ThreadingHTTPServer((HOST, 0), handler)

    url = f"http://{HOST}:{server.server_address[1]}/"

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
