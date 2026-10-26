"""Zistenie IP adresy notebooku v lokálnej sieti a HTTPS certifikát pre mobil."""

from __future__ import annotations

import datetime as dt
import ipaddress
import socket
from pathlib import Path


def lan_ip() -> str:
    """IP adresa, cez ktorú notebook vidí sieť (neposiela sa žiadny paket)."""
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("10.255.255.255", 1))
        return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"
    finally:
        s.close()


def ensure_certificate(cert_dir: Path, ips: list[str]) -> tuple[Path, Path] | None:
    """Vytvorí self-signed certifikát pre localhost + IP notebooku.

    Mobil pri prvom otvorení ukáže upozornenie na nedôveryhodný certifikát – stačí ho potvrdiť.
    Vráti None, ak nie je nainštalovaná knižnica cryptography.
    """
    try:
        from cryptography import x509
        from cryptography.hazmat.primitives import hashes, serialization
        from cryptography.hazmat.primitives.asymmetric import rsa
        from cryptography.x509.oid import NameOID, ExtendedKeyUsageOID
    except ImportError:
        return None

    cert_dir.mkdir(parents=True, exist_ok=True)
    cert_path, key_path = cert_dir / "cert.pem", cert_dir / "key.pem"
    marker = cert_dir / "ips.txt"
    # Version the marker so older certificates without serverAuth are regenerated.
    wanted = "server-auth-v1:" + ",".join(sorted(set(ips)))
    if cert_path.exists() and key_path.exists() and marker.exists() and marker.read_text() == wanted:
        return cert_path, key_path

    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    name = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, "Hlavicky lokalny server")])
    san = [x509.DNSName("localhost")]
    for ip in set(ips):
        try:
            san.append(x509.IPAddress(ipaddress.ip_address(ip)))
        except ValueError:
            san.append(x509.DNSName(ip))
    now = dt.datetime.now(dt.timezone.utc)
    cert = (
        x509.CertificateBuilder()
        .subject_name(name)
        .issuer_name(name)
        .public_key(key.public_key())
        .serial_number(x509.random_serial_number())
        .not_valid_before(now - dt.timedelta(days=1))
        .not_valid_after(now + dt.timedelta(days=365))
        .add_extension(x509.SubjectAlternativeName(san), critical=False)
        .add_extension(x509.BasicConstraints(ca=False, path_length=None), critical=True)
        .add_extension(x509.ExtendedKeyUsage([ExtendedKeyUsageOID.SERVER_AUTH]), critical=False)
        .add_extension(x509.KeyUsage(digital_signature=True, content_commitment=False,
                                    key_encipherment=True, data_encipherment=False,
                                    key_agreement=False, key_cert_sign=False, crl_sign=False,
                                    encipher_only=False, decipher_only=False), critical=True)
        .sign(key, hashes.SHA256())
    )
    key_path.write_bytes(key.private_bytes(
        serialization.Encoding.PEM,
        serialization.PrivateFormat.TraditionalOpenSSL,
        serialization.NoEncryption(),
    ))
    cert_path.write_bytes(cert.public_bytes(serialization.Encoding.PEM))
    marker.write_text(wanted)
    return cert_path, key_path
