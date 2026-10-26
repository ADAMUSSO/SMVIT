"""Web-to-App-Clip association/card contract; does not emulate Apple's activation."""
import tempfile
import unittest
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from app import create_app
from db import get_db, now


class ClipWebTests(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        self.config = {"DATA_DIR": Path(self.directory.name), "START_WORKER": False,
                       "APP_CLIP_INVOCATION_URL": "", "APPLE_APP_ID_PREFIX": "",
                       "IOS_APP_BUNDLE_ID": "sk.nikolas.ludo.scanner", "IOS_APP_STORE_ID": ""}

    def tearDown(self):
        self.directory.cleanup()

    def configured(self):
        return {**self.config, "APPLE_APP_ID_PREFIX": "ABCDE12345", "IOS_APP_STORE_ID": "123456789",
                "PUBLIC_BASE_URL": "https://scanner.example",
                "APP_CLIP_INVOCATION_URL": "https://scanner.example/app-clip"}

    def token(self, client, name="Babka"):
        design = client.post("/api/designs").json["designId"]
        return client.post(f"/api/designs/{design}/players/1/scan-token", json={"name": name}).json["token"]

    def test_no_fake_association_or_card_by_default(self):
        client = create_app(self.config).test_client()
        self.assertEqual(client.get("/.well-known/apple-app-site-association").status_code, 404)
        self.assertEqual(client.get("/app-clip?token=example").status_code, 404)

    def test_association_has_matching_parent_and_clip_and_no_redirect(self):
        client = create_app(self.configured()).test_client()
        first = client.get("/.well-known/apple-app-site-association")
        second = client.get("/apple-app-site-association")
        self.assertEqual(first.status_code, 200)
        self.assertEqual(first.mimetype, "application/json")
        self.assertEqual(first.json, second.json)
        self.assertEqual(first.json["appclips"]["apps"], ["ABCDE12345.sk.nikolas.ludo.scanner.Clip"])
        self.assertEqual(first.json["applinks"]["details"][0]["appIDs"], ["ABCDE12345.sk.nikolas.ludo.scanner"])

    def test_player_context_reaches_card_and_is_html_escaped(self):
        client = create_app(self.configured()).test_client()
        token = self.token(client, '<img src=x onerror="alert(1)">')
        handoff = client.get(f"/api/scan/{token}").json["scanner"]["url"]
        parts = urlsplit(handoff)
        self.assertEqual(parts.path, "/app-clip")
        self.assertEqual(parse_qs(parts.query)["token"], [token])
        result = client.get(parts.path + "?" + parts.query)
        html = result.get_data(as_text=True)
        self.assertEqual(result.status_code, 200)
        self.assertIn('name="apple-itunes-app"', html)
        self.assertIn('app-id=123456789, app-clip-bundle-id=sk.nikolas.ludo.scanner.Clip, app-clip-display=card', html)
        self.assertIn(f'/sken.html?token={token}', html)
        self.assertNotIn('<img src=x', html)
        self.assertIn('&lt;img', html)
        self.assertEqual(result.headers["Cache-Control"], "no-store")
        self.assertEqual(result.headers["Referrer-Policy"], "no-referrer")

    def test_invalid_expired_or_ambiguous_token_has_no_card(self):
        app = create_app(self.configured())
        client = app.test_client()
        token = self.token(client)
        self.assertEqual(client.get("/app-clip").status_code, 400)
        self.assertEqual(client.get(f"/app-clip?token={token}&token={token}").status_code, 400)
        self.assertEqual(client.get("/app-clip?token=unknown").status_code, 404)
        with app.app_context():
            db = get_db()
            db.execute("UPDATE scan_tokens SET expires_at = ?", (now() - 1,))
            db.commit()
        self.assertEqual(client.get(f"/app-clip?token={token}").status_code, 410)

    def test_submitted_scan_returns_to_web_without_activation_meta(self):
        app = create_app(self.configured())
        client = app.test_client()
        token = self.token(client)
        with app.app_context():
            db = get_db()
            db.execute("UPDATE scan_tokens SET finished_at = ?", (now(),))
            db.commit()
        result = client.get(f"/app-clip?token={token}")
        self.assertEqual(result.status_code, 302)
        self.assertEqual(result.headers["Location"], f"/sken.html?token={token}")
        self.assertNotIn('apple-itunes-app', result.get_data(as_text=True))

    def test_bad_configuration_is_rejected_before_serving(self):
        for changes in [{"APPLE_APP_ID_PREFIX": "short"}, {"IOS_APP_STORE_ID": '1" onload="bad'},
                        {"IOS_APP_BUNDLE_ID": "*.wildcard"}, {"IOS_APP_STORE_ID": ""},
                        {"PUBLIC_BASE_URL": "http://scanner.example"},
                        {"PUBLIC_BASE_URL": "https://another.example"}]:
            with self.subTest(changes=changes), self.assertRaises(ValueError):
                create_app({**self.configured(), **changes})
