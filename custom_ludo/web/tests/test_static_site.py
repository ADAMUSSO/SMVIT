"""Smoke testy webu bez backendu (mock režim, všetko zostáva v prehliadači). Spúšťajú sa iba ručne.

Spustenie (z priečinka custom_ludo):
    python -m pip install -r web/tests/requirements.txt && python -m playwright install chromium
    python -m pytest web/tests -q
"""

from __future__ import annotations

import re
from urllib.parse import urlsplit

import pytest
from playwright.sync_api import expect

from conftest import ALLOWED_HOSTS, WEB_DIR

PAGES = ["index.html", "hraci.html", "doska.html", "nahlad.html", "objednavka.html", "sken.html", "vyhodnotenie.html", "diely.html"]
PLACEHOLDER = re.compile(r"\[(CENA|VÝŠKA|DOPLNIŤ)")


@pytest.mark.parametrize("path", PAGES)
def test_page_loads_without_errors_or_placeholders(watch, base_url, path):
    page = watch.page
    page.goto(f"{base_url}/{path}")
    page.wait_for_load_state("networkidle")
    assert watch.errors == []
    assert not PLACEHOLDER.search(page.content())
    assert page.title().endswith("Hravo") or page.title().startswith("Hravo")


def test_figurine_image_exists_for_every_head_and_color():
    palette = re.findall(r"hex: '#([0-9A-Fa-f]{6})'", (WEB_DIR / "js" / "utils.js").read_text(encoding="utf-8"))
    assert len(palette) == 8
    for variant in range(4):
        for color in palette:
            assert (WEB_DIR / "assets" / "figurky" / f"{variant}-{color.lower()}.webp").exists()
    assert (WEB_DIR / "assets" / "figurky" / "turntable.webp").exists()


def test_demo_sends_no_data_anywhere(watch, base_url):
    """Celý konfigurátor v ukážke: žiadne POST/PUT a žiadne cudzie servery okrem fontov a QR knižnice."""
    page = watch.page
    for path in ["index.html", "hraci.html?demo", "doska.html", "nahlad.html", "objednavka.html", "sken.html"]:
        page.goto(f"{base_url}/{path}")
        page.wait_for_load_state("networkidle")
    origin = urlsplit(base_url).netloc
    for method, url in watch.requests:
        parts = urlsplit(url)
        if parts.scheme in ("data", "blob"):
            continue
        assert parts.netloc == origin or parts.netloc in ALLOWED_HOSTS, url
        if parts.netloc == origin and parts.path.startswith("/api/"):
            assert (method, parts.path) == ("GET", "/api/health"), url
        assert method == "GET", url


def test_landing_price_follows_player_count(watch, base_url):
    page = watch.page
    page.goto(f"{base_url}/index.html")
    expect(page.locator("#price-set")).to_have_text("49,95 €")
    expect(page.locator("#price-catalog")).to_have_text("44,95 €")
    expect(page.locator("#price-extra")).to_have_text("1,25 €")
    page.click("#qty-inc")
    expect(page.locator("#price-set")).to_have_text("51,20 €")
    expect(page.locator("#price-catalog")).to_have_text("46,20 €")
    page.click("#qty-dec")
    expect(page.locator("#price-set")).to_have_text("49,95 €")


def test_player_summary_price_updates(watch, base_url):
    page = watch.page
    page.goto(f"{base_url}/hraci.html?reset")
    expect(page.locator("#summary-price")).to_have_text("44,95 €")
    page.get_by_label("Vybrať hotové figúrky").check()
    page.click('[data-action="add"]')
    expect(page.locator("#summary-price")).to_have_text("46,20 €")
    page.get_by_label("Naskenovať vlastné hlavy").check()
    expect(page.locator("#summary-price")).to_have_text("51,20 €")
    expect(page.locator("#summary-modeling")).to_contain_text("5 €")


@pytest.mark.parametrize(
    "mode,set_price,courier_total,pickup_total",
    [("scan", "51,20 €", "56,10 €", "54,10 €"), ("catalog", "46,20 €", "51,10 €", "49,10 €")],
)
def test_order_total_includes_players_and_shipping(watch, base_url, mode, set_price, courier_total, pickup_total):
    page = watch.page
    page.goto(f"{base_url}/index.html")
    players = [{"id": i, "name": f"Hráč {i}", "color": c, "variant": i % 4, "status": "done", "catalogId": "boy-1-0"}
               for i, c in enumerate(["#CF3420", "#2B56E0", "#F5B700", "#117F48", "#7B3FD0"], start=1)]
    page.evaluate("""([players, figureMode]) => localStorage.setItem('hlavicky:design:v1', JSON.stringify({
        players, figureMode, board: { layout: 'radial', base: '#FFFFFF', round: false, names: [null, null, null, null] },
        approval: { approved: true, version: 1, approvedAt: Date.now(), invalidated: false }, order: null }))""",
                  [players, mode])
    page.goto(f"{base_url}/objednavka.html")
    expect(page.locator("#sum-set-price")).to_have_text(set_price)
    expect(page.locator("#sum-ship-price")).to_have_text("4,90 €")
    expect(page.locator("#sum-total")).to_have_text(courier_total)
    page.check('input[name="shipping"][value="pickup"]')
    expect(page.locator("#sum-ship-price")).to_have_text("2,90 €")
    expect(page.locator("#sum-total")).to_have_text(pickup_total)
    assert watch.errors == []


def test_scan_is_photos_only(watch, base_url):
    page = watch.page
    page.goto(f"{base_url}/sken.html")
    consent = page.locator("#screen-consent")
    expect(consent).to_be_visible()
    expect(page.get_by_text("3D skener")).to_have_count(0)
    expect(page.get_by_text("App Clip")).to_have_count(0)
    expect(page.locator("#photo-consent-copy")).to_contain_text("nikam sa neposielajú")


def test_photo_flow_in_demo(watch, base_url):
    """Súhlas → 3 zábery (bez kamery sa v ukážke použije zástupný záber) → kontrola → odoslané."""
    page = watch.page
    page.goto(f"{base_url}/sken.html")
    page.check("#consent")
    page.click("#start")
    expect(page.locator("#screen-camera")).to_be_visible()
    for _ in range(3):
        expect(page.locator("#shutter")).to_be_enabled()
        page.click("#shutter")
        expect(page.locator("#checking")).to_be_hidden(timeout=10_000)
    expect(page.locator("#screen-review")).to_be_visible()
    expect(page.locator("#review-grid img")).to_have_count(3)
    page.click("#send")
    expect(page.locator("#screen-sent")).to_be_visible()
    assert watch.errors == []


def test_docs_links_point_to_existing_knife_pages():
    """Odkazy z obchodu do dokumentácie (docs/…) musia viesť na existujúci zdroj v knife/content/docs."""
    docs_src = WEB_DIR.parent.parent / "knife" / "content" / "docs"
    for page in ("index.html", "diely.html"):
        html = (WEB_DIR / page).read_text(encoding="utf-8")
        links = re.findall(r'href="docs/([^"#]*)"', html)
        assert links, f"{page} nemá odkaz na dokumentáciu"
        for link in links:
            if not link:
                assert (docs_src / "index.md").exists()
                continue
            assert (docs_src / link.rstrip("/") / "index.md").exists(), f"{page}: docs/{link} neexistuje"


def test_parts_page_prices_match_configurator(watch, base_url):
    page = watch.page
    page.goto(f"{base_url}/diely.html")
    expect(page.locator("#p-set")).to_have_text("49,95 €")
    expect(page.locator("#p-catalog")).to_have_text("44,95 €")
    expect(page.locator("#p-extra")).to_have_text("+1,25 €")
    expect(page.locator("#p-courier")).to_have_text("4,90 €")
    assert watch.errors == []
