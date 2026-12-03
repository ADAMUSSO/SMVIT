"""Verify that the generated transition shares its edges with both meshes."""
import sys
from pathlib import Path

import numpy as np
import pytest

trimesh = pytest.importorskip("trimesh")
pytest.importorskip("shapely")
from shapely.geometry import Polygon

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from triposr_figurine import ASSETS, BODY_CUT, join_surfaces, refine_neck_outline


def test_transition_is_a_single_closed_surface():
    with np.load(ASSETS / "photo_template.npz", allow_pickle=False) as data:
        body = trimesh.Trimesh(data["vertices"].astype(float) * 1000, data["faces"])
    head = trimesh.creation.icosphere(subdivisions=3)
    head.apply_scale([10, 9, 13])
    head.apply_translation([1, -.8, 36])

    figurine = join_surfaces(body, head)

    assert figurine.is_volume
    assert figurine.body_count == 1
    assert np.all(np.bincount(figurine.edges_unique_inverse) == 2)
    assert figurine.bounds[0, 2] == pytest.approx(0)
    for z in np.arange(BODY_CUT + .1, BODY_CUT + 3, .2):
        section = figurine.section([0, 0, 1], [0, 0, z])
        assert section is not None
        assert len(section.discrete) == 1
        assert Polygon(section.discrete[0][:, :2]).is_valid
        assert min(section.extents[:2]) >= 7


def test_chin_aware_neck_reduces_the_front_bulge_below_the_chin():
    original = trimesh.creation.icosphere(subdivisions=3, radius=7)
    original.apply_translation([0, 0, 28])
    baseline, refined = original.copy(), original.copy()

    refine_neck_outline(baseline)
    refine_neck_outline(refined, chin_height=27)

    protected = original.vertices[:, 2] >= 26.35
    front_neck = (original.vertices[:, 1] < -4) & (original.vertices[:, 2] < 25)
    np.testing.assert_array_equal(refined.vertices[protected], baseline.vertices[protected])
    assert np.max(refined.vertices[front_neck, 1] - baseline.vertices[front_neck, 1]) > .5
