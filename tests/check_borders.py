"""Validate geometry and shared edges with Shapely 2.1+ and GEOS 3.12+."""
import json
from pathlib import Path

import shapely
from shapely.geometry import shape

path = Path(__file__).resolve().parents[1] / "data/1454/territories.geojson"
features = json.loads(path.read_text())["features"]
regions = {}
for feature in features:
    name = feature["properties"]["name"]
    area = shape(feature["geometry"])
    assert area.is_valid, (name, shapely.is_valid_reason(area))
    for polygon in area.geoms:
        assert polygon.exterior.is_ccw, name
        assert all(not ring.is_ccw for ring in polygon.interiors), name
    regions[name] = area

# Even a valid collection of individual states may overlap or have T-junctions.
areas = list(regions.values())
if not shapely.coverage_is_valid(areas, gap_width=0.00001):
    edges = shapely.coverage_invalid_edges(areas, gap_width=0.00001)
    raise AssertionError([name for name, edge in zip(regions, edges) if not edge.is_empty])

assert len(regions["Marquisate of Montferrat"].geoms) == 2
assert regions["Kingdom of Naples"].bounds[0] > 12
assert regions["Republic of Genoa"].bounds[1] < 42
print(f"Verified {len(areas)} valid regions with matching shared edges.")

# The same shared-edge test must include neighbouring uncoloured land.
context = shape(json.loads((path.parent / "context.geojson").read_text()))
assert context.is_valid
assert shapely.coverage_is_valid([*areas, context], gap_width=0.00001)
naples = regions["Kingdom of Naples"]
for island in [(13.90, 40.73), (14.02, 40.76), (14.23, 40.55)]:
    assert naples.contains(shapely.Point(island)), island
for sea in [(14.1, 40.7), (14.3, 40.72), (18.12, 38.7)]:
    assert not naples.intersects(shapely.Point(sea)), sea
