"""Repartition the mainland from independent lines. Requires Shapely 2.1+."""
import json
import sys
from pathlib import Path

import shapely as geo
from shapely.geometry import MultiPolygon, Point, mapping, shape
from shapely.ops import polygonize_full

ROOT = Path(__file__).resolve().parents[1] / "data/1454"


def read(name):
    return json.loads((ROOT / f"{name}.geojson").read_text())


def compact(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))


def output(name, content):
    file = ROOT / f"{name}.geojson"
    if "--check" in sys.argv:
        if json.loads(file.read_text()) != json.loads(content):
            raise ValueError(f"Stale {name} geometry")
    else:
        file.write_text(content)


features = read("territories")["features"]
areas = {f["properties"]["name"]: shape(f["geometry"]) for f in features}
areas[None] = shape(read("context"))
# Dissolve every previous political edge. Keep physical coast/lake vertices
# and the allocation of offshore islands, which no frontier here divides.
land = geo.coverage_union_all(list(areas.values()))
mainland = max(land.geoms, key=lambda p: p.area)
parts = {key: [p for p in area.geoms if not mainland.contains(p.representative_point())]
         for key, area in areas.items()}
lines = [shape(f["geometry"]) for f in read("frontiers")["features"]]
for i, line in enumerate(lines):
    if not line.is_simple or any(line.crosses(other) for other in lines[:i]):
        raise ValueError(f"Unexpected crossing at {i}")
# Reuse rounded intersections on repeat runs, especially at lake outlets.
shore = mainland.boundary
lines = [geo.snap(line, shore, 0.000002) for line in lines]
network = geo.union_all([shore, *lines], grid_size=0.000001)
faces, cuts, tails, invalid = polygonize_full(network)
for leftover in [*cuts.geoms, *tails.geoms, *invalid.geoms]:
    if mainland.contains(leftover.interpolate(0.5, normalized=True)):
        raise ValueError(f"Unclosed inland frontier {leftover}")

# City affiliations identify faces. Add anchors for components with no
# mapped settlement, unrepresented jurisdictions and the surrounding land.
anchors = [(shape(f["geometry"]), f["properties"]["state"])
           for f in read("cities")["features"] if f["properties"]["name"] != "Innsbruck"]
anchors.extend([
    (Point(5, 48), None),
    (Point(8.293, 44.17), None),  # Finale
    (Point(12.66, 45.957), None),  # Pordenone
    (Point(13.85, 44.87), "Republic of Venice"),  # Pola
    # Shoreline fragments where the lines cross lagoons twice.
    (Point(12.3274, 45.1567), "Republic of Venice"),  # Chioggia
    (Point(12.1484, 44.5782), "Republic of Venice"),  # Ravenna
    (Point(10.485, 44.074), "Republic of Florence"),  # Barga
    (Point(10.412, 44.15), "Republic of Lucca"),  # Castiglione
    (Point(13.666, 41.455), "Papal States"),  # Pontecorvo claim
])
for face in faces.geoms:
    if not mainland.contains(face.representative_point()):
        continue
    owners = {name for point, name in anchors if face.contains(point)}
    if len(owners) != 1:
        raise ValueError(f"Check {face.representative_point()} with owners {owners}")
    parts[owners.pop()].append(face)

for name, pieces in parts.items():
    merged = geo.coverage_union_all(pieces)
    areas[name] = geo.orient_polygons(geo.normalize(MultiPolygon(geo.get_parts(merged))))
if not geo.coverage_is_valid(list(areas.values()), gap_width=0.00001):
    raise ValueError("Invalid shared boundaries")
if land.symmetric_difference(geo.coverage_union_all(list(areas.values()))).area > 0.00001:
    raise ValueError("Unexpected change to the land mask")
for feature in features:
    feature["geometry"] = mapping(areas[feature["properties"]["name"]])
output("territories", '{\n  "type": "FeatureCollection",\n  "features": [\n    ' +
       ',\n    '.join(map(compact, features)) + '\n  ]\n}\n')
output("context", compact(mapping(areas[None])) + "\n")
