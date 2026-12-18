"""Prepare display coverage separately from the physical land mask."""
import json
from pathlib import Path
import sys

import shapely
from shapely import STRtree
from shapely.geometry import MultiPolygon, Polygon, mapping, shape

root = Path(sys.argv[1])


def read(name):
    return json.loads((root / f"{name}.geojson").read_text())


features = read("territories")["features"]
areas = {f["properties"]["region"]: shape(f["geometry"]) for f in features}
context = shape(read("context"))
land = shapely.coverage_union_all([*areas.values(), context])
original = [*areas.values(), context]
index = STRtree(original)
for region, area in areas.items():
    # Only fill holes with no interior overlap with another jurisdiction.
    lakes = []
    for polygon in area.geoms:
        for ring in polygon.interiors:
            hole = Polygon(ring)
            if not any(
                original[i] is not area and hole.relate_pattern(original[i], "T********")
                for i in index.query(hole)
            ):
                lakes.append(hole)
    if lakes:
        areas[region] = shapely.union_all([area, *lakes])

for feature in read("lagoon-areas")["features"]:
    region = feature["properties"]["region"]
    lagoon = shape(feature["geometry"])
    neighbours = [context, *(area for key, area in areas.items() if key != region)]
    if any(lagoon.relate_pattern(other, "T********") for other in neighbours):
        raise ValueError(f"Lagoon crosses another jurisdiction: {feature['properties']['name']}")
    areas[region] = areas[region].union(lagoon)

coverage = [*areas.values(), context]
if not all(shapely.is_valid(coverage)) or not shapely.coverage_is_valid(coverage):
    raise ValueError("Invalid political coverage after assigning water")

for feature in features:
    area = areas[feature["properties"]["region"]]
    feature["geometry"] = mapping(shapely.orient_polygons(MultiPolygon(shapely.get_parts(area))))
features.append({"type": "Feature", "properties": {}, "geometry": mapping(context)})
json.dump({"features": features, "land": mapping(shapely.orient_polygons(land))}, sys.stdout)
