"""/docs/ servuje zostavenú KNIFE dokumentáciu (knife/ → make build-hravo)."""

from __future__ import annotations

import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app import create_app  # noqa: E402


def make_client(tmp_path, docs_dir):
    app = create_app({
        "DATA_DIR": tmp_path / "data",
        "DOCS_DIR": docs_dir,
        "GENERATOR": "mock",
        "START_WORKER": False,
        "TESTING": True,
        "APP_CLIP_INVOCATION_URL": "",
    })
    return app.test_client()


@pytest.fixture()
def docs(tmp_path):
    root = tmp_path / "build"
    (root / "en" / "knifes" / "parts").mkdir(parents=True)
    (root / "index.html").write_text("<h1>Hravo docs</h1>", encoding="utf-8")
    (root / "404.html").write_text("<h1>Not found</h1>", encoding="utf-8")
    (root / "en" / "knifes" / "parts" / "index.html").write_text("<h1>Parts</h1>", encoding="utf-8")
    (root / "assets").mkdir()
    (root / "assets" / "app.css").write_text("body{}", encoding="utf-8")
    (tmp_path / "secret.txt").write_text("nope", encoding="utf-8")
    return root


def test_docs_home_and_pages(tmp_path, docs):
    c = make_client(tmp_path, docs)
    assert c.get("/docs").status_code == 302
    assert b"Hravo docs" in c.get("/docs/").data
    # Docusaurus odkazuje bez lomítka aj s ním – obe vedú na <cesta>/index.html
    assert b"Parts" in c.get("/docs/en/knifes/parts").data
    assert b"Parts" in c.get("/docs/en/knifes/parts/").data
    css = c.get("/docs/assets/app.css")
    assert css.status_code == 200 and css.mimetype == "text/css"


def test_docs_unknown_page_and_traversal(tmp_path, docs):
    c = make_client(tmp_path, docs)
    missing = c.get("/docs/en/nothing-here")
    assert missing.status_code == 404 and b"Not found" in missing.data
    assert c.get("/docs/../secret.txt").status_code == 404
    assert c.get("/docs/%2e%2e/secret.txt").status_code == 404


def test_docs_not_built_explains_how(tmp_path):
    c = make_client(tmp_path, tmp_path / "missing-build")
    r = c.get("/docs/")
    assert r.status_code == 404
    assert "make build-hravo" in r.get_data(as_text=True)


def test_shop_still_served(tmp_path, docs):
    c = make_client(tmp_path, docs)
    assert c.get("/").status_code == 200
