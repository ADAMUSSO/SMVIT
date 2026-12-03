"""Check exported figurines with the PrusaSlicer command-line interface."""
from __future__ import annotations

import argparse
import re
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory


def verify(slicer: Path, stl: Path, work: Path, profile: Path | None) -> None:
    command = [str(slicer), "--datadir", str(work / "settings")]
    inspection = subprocess.run(
        [*command, "--info", str(stl)], check=True, capture_output=True, text=True, timeout=60,
    )
    info = dict(re.findall(r"^([a-z_]+)\s*=\s*(\S+)", inspection.stdout, flags=re.MULTILINE))
    repair_keys = ("degenerate_facets", "facets_removed", "facets_added", "facets_reversed", "edges_fixed")
    if (info.get("manifold") != "yes" or info.get("number_of_parts") != "1"
            or any(int(info.get(key, 0)) for key in repair_keys)):
        raise ValueError(f"{stl.name}: PrusaSlicer found an invalid mesh or repaired it.")
    if abs(float(info.get("min_z", "inf"))) > .001:
        raise ValueError(f"{stl.name}: model does not sit on the bed at Z = 0.")

    # Default to a generic FDM validation profile. The toolpaths are temporary.
    settings = ["--load", str(profile)] if profile else [
        "--nozzle-diameter", "0.4", "--layer-height", "0.12", "--first-layer-height", "0.2",
        "--support-material", "--brim-width", "3", "--perimeters", "3", "--center", "100,100",
    ]
    output = work / (stl.stem + ".gcode")
    result = subprocess.run(
        [*command, *settings, "--export-gcode", "--output", str(output), str(stl)],
        check=True, capture_output=True, text=True, timeout=180,
    )
    if not output.is_file() or output.stat().st_size == 0:
        raise ValueError(f"{stl.name}: no toolpaths were generated.")
    if re.search(r"repair|slicing error|empty layer", result.stdout + result.stderr, re.IGNORECASE):
        raise ValueError(f"{stl.name}: PrusaSlicer reported a slicing issue.")
    print(f"{stl.name}: 1 solid, {info['size_z']} mm, sliced without repairs")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--slicer", type=Path, required=True, help="PrusaSlicer CLI executable")
    parser.add_argument("--profile", type=Path, help="Optional PrusaSlicer .ini for the target printer")
    parser.add_argument("models", nargs="+", type=Path)
    args = parser.parse_args()
    for model in args.models:
        with TemporaryDirectory(prefix="hravo-slice-") as directory:
            try:
                verify(args.slicer.resolve(), model.resolve(), Path(directory),
                       args.profile.resolve() if args.profile else None)
            except subprocess.CalledProcessError as exc:
                parser.exit(1, (exc.stderr or exc.stdout or str(exc)) + "\n")
            except (OSError, ValueError, subprocess.TimeoutExpired) as exc:
                parser.exit(1, str(exc) + "\n")


if __name__ == "__main__":
    main()
