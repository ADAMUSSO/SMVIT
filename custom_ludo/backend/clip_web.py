"""Domain association and Safari App Clip card; disabled until real Apple IDs exist."""
import re
from urllib.parse import urlsplit

from flask import Blueprint, current_app, jsonify, redirect, render_template, request, url_for

from api import error, token_row

bp = Blueprint("clip_web", __name__)


def validate_clip_web_config(cfg):
    for key, pattern in [("APPLE_APP_ID_PREFIX", r"[A-Z0-9]{10}"),
                         ("IOS_APP_BUNDLE_ID", r"[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+){2,}"),
                         ("IOS_APP_STORE_ID", r"[1-9][0-9]*")]:
        value = cfg[key]
        if value and not re.fullmatch(pattern, value):
            raise ValueError(f"Neplatné nastavenie {key}.")
    invocation = urlsplit(cfg["APP_CLIP_INVOCATION_URL"])
    if invocation.path == "/app-clip":
        public = urlsplit(cfg["PUBLIC_BASE_URL"])
        if (not all(cfg[k] for k in ("APPLE_APP_ID_PREFIX", "IOS_APP_BUNDLE_ID", "IOS_APP_STORE_ID"))
                or public.scheme != "https" or public.netloc != invocation.netloc
                or public.path not in ("", "/")):
            raise ValueError("App Clip karta potrebuje reálne Apple ID nastavenia a rovnaký HTTPS PUBLIC_BASE_URL.")


@bp.get("/.well-known/apple-app-site-association")
@bp.get("/apple-app-site-association")
def association():
    cfg = current_app.config
    if not cfg["APPLE_APP_ID_PREFIX"] or not cfg["IOS_APP_BUNDLE_ID"]:
        return error("Prepojenie App Clipu ešte nie je nakonfigurované.", 404)
    parent = f"{cfg['APPLE_APP_ID_PREFIX']}.{cfg['IOS_APP_BUNDLE_ID']}"
    response = jsonify({
        "appclips": {"apps": [f"{parent}.Clip"]},
        "applinks": {"details": [{"appIDs": [parent], "components": [
            {"/": "/sken.html"}, {"/": "/app-clip"},
        ]}]},
    })
    response.headers["Cache-Control"] = "public, max-age=3600"
    return response


@bp.get("/app-clip")
def launch_card():
    cfg = current_app.config
    invocation = urlsplit(cfg["APP_CLIP_INVOCATION_URL"])
    if invocation.path != "/app-clip" or not all(cfg[k] for k in (
            "APPLE_APP_ID_PREFIX", "IOS_APP_BUNDLE_ID", "IOS_APP_STORE_ID")):
        return error("App Clip ešte nie je sprístupnený.", 404)
    tokens = request.args.getlist("token")
    if len(tokens) != 1:
        return error("Chýba jednoznačný token hráča.", 400)
    row, err = token_row(tokens[0])
    if err:
        return err
    back = url_for("static_files", path="sken.html", token=row["token"])
    if row["finished_at"] is not None:
        return redirect(back)
    response = current_app.make_response(render_template(
        "app_clip.html", player=row["name"] or f"Hráč {row['local_id']}", back=back,
        store_id=cfg["IOS_APP_STORE_ID"], bundle_id=f"{cfg['IOS_APP_BUNDLE_ID']}.Clip"))
    response.headers["Cache-Control"] = "no-store"
    response.headers["Referrer-Policy"] = "no-referrer"
    return response
