"""Compare the 1454 migration with the archived Leaflet arrays."""
import json
from pathlib import Path

root = Path(__file__).resolve().parents[1]
prototype = (root / "archive/Italy_1454_v4.html").read_text()


def original(name):
    return json.loads(prototype.split(f"const {name}=")[1].split(";")[0])


def features(name):
    data = json.loads((root / f"data/1454/{name}.geojson").read_text())
    assert data["type"] == "FeatureCollection"
    return data["features"]


major = prototype.split("new Set('")[1].split("'")[0].split()
for city, (name, lat, lon) in zip(features("cities"), original("cities"), strict=True):
    assert city["properties"] == {"name": name, "major": name in major}
    assert city["geometry"] == {"type": "Point", "coordinates": [lon, lat]}

for state, (name, color, polygons) in zip(
    features("territories"), original("states"), strict=True
):
    assert state["properties"]["name"] == name
    assert state["properties"]["color"] == color
    assert state["geometry"]["type"] == "MultiPolygon"
    expected = [[[point[::-1] for point in ring] for ring in poly] for poly in polygons]
    assert state["geometry"]["coordinates"] == expected, name
    for poly in expected:
        for ring in poly:
            assert len(ring) >= 4 and ring[0] == ring[-1], name
print("All settlements and territories match v4.")
