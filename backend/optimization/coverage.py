import numpy as np
import math

def compute_coverage(grid_w, grid_h, cam, range_dist, fov):

    coverage = np.zeros((grid_h, grid_w), dtype=bool)

    cx = cam["x"]
    cy = cam["y"]
    angle = cam["angle"]

    half_fov = math.radians(fov/2)

    for y in range(grid_h):
        for x in range(grid_w):

            dx = x - cx
            dy = y - cy

            dist = math.sqrt(dx*dx + dy*dy)

            if dist > range_dist:
                continue

            theta = math.atan2(dy,dx)

            diff = abs(theta - angle)

            if diff <= half_fov:
                coverage[y,x] = True

    return coverage