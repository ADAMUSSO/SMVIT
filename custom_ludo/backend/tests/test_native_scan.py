"""Native upload contract; runnable with unittest as well as pytest."""
import struct
import io
import sys
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from contextlib import redirect_stdout
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app import create_app
from db import get_db, now
from generator import Worker


def pointcloud(count=120, shift=0.0):
    header = (f"ply\nformat binary_little_endian 1.0\nelement vertex {count}\n" +
              "".join(f"property float {name}\n" for name in ("x", "y", "z", "nx", "ny", "nz")) +
              "end_header\n").encode()
    return header + b"".join(struct.pack("<6f", i / 1000 + shift, .1, .3, 0, 0, 1) for i in range(count))


class NativeScanTests(unittest.TestCase):
    def setUp(self):
        self.folder = tempfile.TemporaryDirectory()
        self.app = create_app({"DATA_DIR": Path(self.folder.name), "START_WORKER": False,
                               "TESTING": True, "APP_CLIP_INVOCATION_URL": ""})
        self.client = self.app.test_client()
        self.design = self.client.post("/api/designs").json["designId"]
        self.token = self.new_token(1)

    def tearDown(self):
        self.folder.cleanup()

    def new_token(self, player):
        return self.client.post(f"/api/designs/{self.design}/players/{player}/scan-token",
                                json={"name": f"Hráč {player}"}).json["token"]

    def upload(self, data=None, token=None, client=None):
        return (client or self.client).post(f"/api/scan/{token or self.token}/model",
                                            data=pointcloud() if data is None else data,
                                            content_type="application/octet-stream")

    def status(self, player=1):
        return self.client.get(f"/api/designs/{self.design}/players/{player}/status").json

    def test_upload_is_bound_to_player_and_download_is_exact(self):
        self.new_token(2)
        data = pointcloud()
        result = self.upload(data)
        self.assertEqual(result.status_code, 201)
        self.assertEqual(result.json, {"status": "scan_received", "vertices": 120})
        status = self.status()
        self.assertEqual((status["status"], status["scanVersion"], status["modelUrl"]), ("scan_received", 1, None))
        self.assertEqual(self.status(2)["status"], "waiting")
        with self.client.get(status["scanUrl"]) as response:
            self.assertEqual(response.data, data)
        self.assertTrue(self.client.get(f"/api/scan/{self.token}").json["submitted"])
        self.assertFalse(Worker(self.app).process_next())

    def test_lost_response_retry_does_not_create_second_scan(self):
        self.assertEqual(self.upload().status_code, 201)
        self.assertEqual(self.upload().status_code, 200)
        self.assertEqual(self.upload(pointcloud(shift=.1)).status_code, 409)
        self.assertEqual(self.status()["scanVersion"], 1)
        with self.app.app_context():
            self.assertEqual(get_db().execute("SELECT count(*) FROM scan_uploads").fetchone()[0], 1)

    def test_native_and_photo_completion_cannot_overwrite_each_other(self):
        self.upload()
        self.assertEqual(self.client.post(f"/api/scan/{self.token}/finish").status_code, 409)
        second = self.new_token(1)
        with self.app.app_context():
            db = get_db()
            db.execute("UPDATE players SET status = 'generating'")
            db.commit()
        self.assertEqual(self.upload(token=second).status_code, 409)

    def test_invalid_expired_and_consumed_tokens(self):
        self.assertEqual(self.upload(token="unknown").status_code, 404)
        with self.app.app_context():
            db = get_db()
            db.execute("UPDATE scan_tokens SET expires_at = ?", (now() - 1,))
            db.commit()
        self.assertEqual(self.upload().status_code, 410)
        self.assertEqual(self.status()["status"], "waiting")

    def test_malformed_geometry_and_oversized_payload_are_rejected(self):
        valid = pointcloud()
        bad = [b"", b"not a scan", valid[:-1], valid + b"extra", pointcloud(1),
               valid.replace(b"binary_little_endian", b"ascii"),
               valid.replace(b"element vertex 120", b"element vertex 999999999999999"),
               valid[:-4] + struct.pack("<f", float("nan")), pointcloud(shift=20)]
        for payload in bad:
            with self.subTest(payload_size=len(payload)):
                self.assertEqual(self.upload(payload).status_code, 400)
        self.assertEqual(self.client.post(f"/api/scan/{self.token}/model", data=valid).status_code, 415)
        self.app.config["MAX_CONTENT_LENGTH"] = 100
        self.assertEqual(self.upload().status_code, 413)
        self.assertEqual(self.status()["status"], "waiting")
        self.assertFalse(list(Path(self.folder.name).glob("scans/**/*.ply")))

    def test_simultaneous_retry_accepts_only_one_version(self):
        def send(_):
            with self.app.test_client() as client:
                return self.upload(client=client).status_code
        with ThreadPoolExecutor(max_workers=2) as pool:
            self.assertEqual(sorted(pool.map(send, range(2))), [200, 201])
        self.assertEqual(self.status()["scanVersion"], 1)

    def test_new_scan_replaces_current_download_without_deleting_history(self):
        self.upload()
        old = self.status()["scanUrl"]
        token = self.new_token(1)
        updated = pointcloud(shift=.1)
        self.assertEqual(self.upload(updated, token).status_code, 201)
        self.assertEqual(self.status()["scanVersion"], 2)
        with self.client.get(old) as response:
            self.assertEqual(response.data, updated)
        with self.app.app_context():
            self.assertEqual(get_db().execute("SELECT count(*) FROM scan_uploads").fetchone()[0], 2)

    def test_schema_reopens_existing_database(self):
        self.upload()
        reopened = create_app({"DATA_DIR": Path(self.folder.name), "START_WORKER": False})
        status = reopened.test_client().get(f"/api/designs/{self.design}/players/1/status").json
        self.assertEqual(status["status"], "scan_received")

    def test_https_certificate_covers_public_host_outside_docker(self):
        from app import main
        from cryptography import x509
        from cryptography.x509.oid import ExtendedKeyUsageOID
        from ipaddress import ip_address
        self.app.config.update(HTTPS=True, PUBLIC_BASE_URL="https://192.168.100.134:8444")
        with patch("app.create_app", return_value=self.app), patch("app.lan_ip", return_value="172.17.0.2"), \
                patch.object(self.app, "run"), redirect_stdout(io.StringIO()):
            main()
        certificate = x509.load_pem_x509_certificate((Path(self.folder.name) / "certs/cert.pem").read_bytes())
        names = certificate.extensions.get_extension_for_class(x509.SubjectAlternativeName).value
        self.assertIn(ip_address("192.168.100.134"), names.get_values_for_type(x509.IPAddress))
        usage = certificate.extensions.get_extension_for_class(x509.ExtendedKeyUsage).value
        self.assertIn(ExtendedKeyUsageOID.SERVER_AUTH, usage)


if __name__ == "__main__":
    unittest.main()
