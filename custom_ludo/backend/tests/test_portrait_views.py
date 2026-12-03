"""Verify that the side photographs constrain depth missing from a front view."""
import sys
from pathlib import Path

import numpy as np
import pytest

pytest.importorskip("scipy")
pytest.importorskip("cv2")
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from portrait_views import triangulate


def test_opposing_images_recover_missing_nose_depth():
    actual = np.array([[-.21, -.02, .10], [0, -.12, .29], [.21, -.02, .10]])
    front_estimate = actual.copy()
    front_estimate[1, 2] = .15
    front_camera = np.eye(3)[:2]
    side_cameras = [np.array([[np.cos(yaw), 0, np.sin(yaw)], [0, 1, 0]])
                    for yaw in (-np.pi / 4, np.pi / 4)]
    measured = [(front_estimate, front_camera, actual @ front_camera.T)]
    measured += [(front_estimate, camera, actual @ camera.T) for camera in side_cameras]

    refined = triangulate(measured)

    assert refined[1, 2] > .25
    assert refined[1, 2] < actual[1, 2]
    np.testing.assert_allclose(refined[[0, 2]], actual[[0, 2]], atol=1e-8)
