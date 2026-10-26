#!/usr/bin/env python3
"""Check project relationships and, optionally, an unsigned .xcarchive (not App Review)."""
import json
import plistlib
import subprocess
import sys
from pathlib import Path

root = Path(__file__).resolve().parent
project = json.loads(subprocess.check_output([
    "/usr/bin/plutil", "-convert", "json", "-o", "-", str(root / "HlavickyScanner.xcodeproj/project.pbxproj")]))
objects = project["objects"]
targets = [obj for obj in objects.values() if obj["isa"] == "PBXNativeTarget"]
parent = next(obj for obj in targets if obj["productType"] == "com.apple.product-type.application")
clip = next(obj for obj in targets if obj["productType"] == "com.apple.product-type.application.on-demand-install-capable")
assert len(targets) == 2
assert any(objects[dep]["target"] == next(k for k, v in objects.items() if v is clip) for dep in parent["dependencies"])
assert any(objects[phase].get("name") == "Embed App Clips" and
           any(objects[file].get("fileRef") == clip["productReference"] for file in objects[phase]["files"])
           for phase in parent["buildPhases"])
for obj in objects.values():
    if obj["isa"] == "XCLocalSwiftPackageReference":
        assert not Path(obj["relativePath"]).is_absolute(), "Package path must be relative"
        assert (root / obj["relativePath"]).is_dir(), "SDK checkout is missing"
entitlements = plistlib.loads((root / "Config/Clip.entitlements").read_bytes())
assert entitlements["com.apple.developer.parent-application-identifiers"] == ["$(AppIdentifierPrefix)$(LUDO_APP_BUNDLE_ID)"]
assert entitlements["com.apple.developer.associated-domains"] == ["appclips:$(LUDO_ASSOCIATED_DOMAIN)"]
print("PASS: parent target, App Clip product type, embedding, target dependency, entitlements, relative SDK paths")

if len(sys.argv) > 1:
    archive = Path(sys.argv[1]).resolve()
    archive_info = plistlib.loads((archive / "Info.plist").read_bytes())
    assert "ApplicationProperties" in archive_info, "Archive must be an application archive"
    app = archive / "Products/Applications/HlavickyScanner.app"
    embedded = app / "AppClips/HlavickyScannerClip.app"
    parent_info = plistlib.loads((app / "Info.plist").read_bytes())
    clip_info = plistlib.loads((embedded / "Info.plist").read_bytes())
    assert "NSAppClip" not in parent_info and "NSAppClip" in clip_info
    assert clip_info["CFBundleIdentifier"] == parent_info["CFBundleIdentifier"] + ".Clip"
    assert clip_info["CFBundleShortVersionString"] == parent_info["CFBundleShortVersionString"]
    assert clip_info["CFBundleVersion"] == parent_info["CFBundleVersion"]
    for bundle, info in [(app, parent_info), (embedded, clip_info)]:
        executable = bundle / info["CFBundleExecutable"]
        assert "arm64" in subprocess.check_output(["/usr/bin/lipo", "-archs", str(executable)], text=True)
        dependencies = subprocess.check_output(["/usr/bin/otool", "-L", str(executable)], text=True)
        for framework in ("StandardCyborgFusion", "StandardCyborgUI"):
            assert (bundle / f"Frameworks/{framework}.framework/{framework}").is_file()
            assert f"@rpath/{framework}.framework/{framework}" in dependencies
    assert not list(embedded.rglob("*.mlmodelc")), "Unused models must not inflate App Clip"
    size = sum(file.stat().st_size for file in embedded.rglob("*") if file.is_file())
    print(f"PASS: application archive contains arm64 App Clip, matching IDs/versions and embedded frameworks; Clip files: {size:,} bytes")
    print("Unsigned file size is not an App Thinning Size Report; signing, camera and real invocation still require device validation.")
