"""Spoločné fixtures: web/ sa servuje ako obyčajné statické súbory, bez backendu.

Bez backendu beží frontend v mock režime – všetko zostáva v prehliadači.
Lokálne možno použiť nainštalovaný Chrome namiesto stiahnutého Chromia: BROWSER_CHANNEL=chrome
"""

from __future__ import annotations

import functools
import os
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import pytest
from playwright.sync_api import sync_playwright

WEB_DIR = Path(__file__).resolve().parents[1]

# Okrem vlastného originu smie stránka načítať iba fonty a knižnicu na QR kód.
ALLOWED_HOSTS = {"fonts.googleapis.com", "fonts.gstatic.com", "cdn.jsdelivr.net"}


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@pytest.fixture(scope="session")
def base_url():
    handler = functools.partial(QuietHandler, directory=str(WEB_DIR))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    yield f"http://127.0.0.1:{server.server_port}"
    server.shutdown()


@pytest.fixture(scope="session")
def browser():
    with sync_playwright() as p:
        b = p.chromium.launch(channel=os.environ.get("BROWSER_CHANNEL") or None)
        yield b
        b.close()


class PageWatch:
    """Zbiera chyby z konzoly a všetky sieťové požiadavky stránky."""

    def __init__(self, page, base_url):
        self.page = page
        self.base_url = base_url
        self.errors: list[str] = []
        self.requests: list[tuple[str, str]] = []
        page.on("pageerror", lambda exc: self.errors.append(f"pageerror: {exc}"))
        page.on("console", self._console)
        page.on("request", lambda req: self.requests.append((req.method, req.url)))
        # Statický hosting nemá /api – detekcia backendu (GET /api/health) dostane 404 bez šumu v konzole.
        page.route("**/api/**", lambda route: route.fulfill(status=404, body="{}"))

    def _console(self, msg):
        # 404 na /api/health je očakávaná sonda; ostatné chyby nás zaujímajú
        if msg.type == "error" and "/api/" not in (msg.location or {}).get("url", ""):
            self.errors.append(f"console: {msg.text}")


@pytest.fixture()
def watch(browser, base_url):
    context = browser.new_context(viewport={"width": 1280, "height": 900}, locale="sk-SK")
    page = context.new_page()
    page.set_default_timeout(15_000)
    w = PageWatch(page, base_url)
    yield w
    context.close()
