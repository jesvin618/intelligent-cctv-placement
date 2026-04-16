from flask import Flask, render_template, request, jsonify
import os
import math

app = Flask(__name__)

UPLOAD_FOLDER = "static/uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/upload", methods=["POST"])
def upload():

    file = request.files["image"]
    path = os.path.join(UPLOAD_FOLDER, "plan.png")
    file.save(path)

    return jsonify({"image": "/static/uploads/plan.png"})


# -------- COVERAGE MODEL (GRID SAMPLING) --------

def compute_coverage(width, height, cam, range_dist, fov):

    grid_step = 20  # sampling resolution

    cx = cam["x"]
    cy = cam["y"]
    angle = cam["angle"]

    half_fov = math.radians(fov / 2)

    covered_points = set()

    for y in range(0, height, grid_step):
        for x in range(0, width, grid_step):

            dx = x - cx
            dy = y - cy

            dist = math.sqrt(dx * dx + dy * dy)

            if dist > range_dist:
                continue

            theta = math.atan2(dy, dx)

            diff = abs(theta - angle)

            if diff <= half_fov:
                covered_points.add((x, y))

    return covered_points


# -------- GREEDY OPTIMIZER --------

def greedy_optimize(width, height, cameras, range_dist, fov, target):

    grid_step = 20

    total_cells = (width // grid_step) * (height // grid_step)

    covered = set()
    remaining = cameras.copy()
    selected = []

    while len(covered) / total_cells < target:

        best = None
        best_gain = 0
        best_cov = None

        for cam in remaining:

            cov = compute_coverage(width, height, cam, range_dist, fov)

            gain = len(cov - covered)

            if gain > best_gain:
                best_gain = gain
                best = cam
                best_cov = cov

        # stop if camera adds very little coverage
        if best is None or best_gain < 5:
            break

        selected.append(best)

        covered |= best_cov

        remaining.remove(best)

    return selected


# -------- OPTIMIZATION API --------

@app.route("/optimize", methods=["POST"])
def optimize():

    data = request.json

    cameras = data["cameras"]
    width = int(data["width"])
    height = int(data["height"])
    range_dist = float(data["range"])
    fov = float(data["fov"])
    target = float(data["target"]) / 100

    selected = greedy_optimize(width, height, cameras, range_dist, fov, target)

    return jsonify(selected)


if __name__ == "__main__":
    app.run(debug=True)