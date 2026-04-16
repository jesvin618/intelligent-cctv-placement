import numpy as np
from optimization.coverage import compute_coverage

def greedy_optimize(width,height,cameras,range_dist,fov,target):

    total_cells = width*height
    covered = np.zeros((height,width),dtype=bool)

    selected=[]

    while covered.sum()/total_cells < target:

        best=None
        best_gain=0
        best_cov=None

        for cam in cameras:

            cov = compute_coverage(width,height,cam,range_dist,fov)

            gain = np.logical_and(cov,~covered).sum()

            if gain>best_gain:

                best_gain=gain
                best=cam
                best_cov=cov

        if best is None:
            break

        selected.append(best)

        covered = np.logical_or(covered,best_cov)

        cameras.remove(best)

    return selected