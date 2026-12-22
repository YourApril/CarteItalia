"""Check settlement data, territory identities and historical control points."""
import hashlib
import json
from pathlib import Path

root = Path(__file__).resolve().parents[1]


def features(name):
    data = json.loads((root / f"data/1454/{name}.geojson").read_text())
    assert data["type"] == "FeatureCollection"
    return data["features"]


cities = features("cities")
assert len(cities) == 175
# Review this baseline when intentionally changing names, positions or prominence.
records = [(c["properties"]["name"], c["properties"]["major"], c["geometry"]["coordinates"]) for c in cities]
digest = hashlib.sha256(json.dumps(records, sort_keys=True).encode()).hexdigest()
assert digest == "ed97738c14898b2224ca855cb70ea7d7853a0b314413f80e93da83896058e52e"
for city in cities:
    assert city["geometry"]["type"] == "Point"
    if "geonames" in city["properties"]:
        assert isinstance(city["properties"]["geonames"], int)


def inside(point, ring):
    """Count eastward ray crossings, excluding horizontal edges."""
    x, y = point
    odd = False
    for (a, b), (c, d) in zip(ring, ring[1:]):
        if (b > y) != (d > y) and x < a + (y - b) * (c - a) / (d - b):
            odd = not odd
    return odd


def covers(point, polygons):
    return any(
        inside(point, shell) and not any(inside(point, hole) for hole in holes)
        for shell, *holes in polygons
    )


states = features("territories")
assert len(states) == 26
profiles = json.loads((root / "data/1454/profiles.json").read_text())
assert set(profiles) == {f["properties"]["region"] for f in states}
for region, profile in profiles.items():
    assert all(profile[key].strip() for key in ("office", "ruler", "summary")), region
    assert profile["source"].startswith("https://"), region
areas = {}
colors = {}
for state in states:
    props = state["properties"]
    name = props["name"]
    assert name not in areas and props["accuracy"] == "approximate"
    colors[name] = props["color"]
    assert state["geometry"]["type"] == "MultiPolygon"
    areas[name] = state["geometry"]["coordinates"]
    assert areas[name], name
    for poly in areas[name]:
        for ring in poly:
            assert len(ring) >= 4 and ring[0] == ring[-1], name
            assert all(4 < x < 19 and 35 < y < 48 for x, y in ring), name

assert len(areas) == len(states)
assert len(set(colors.values())) == len(colors)
major_colors = {
    "Republic of Florence": "#a25c2d",
    "Duchy of Milan": "#375a8c",
    "Papal States": "#a48b3b",
    "Republic of Venice": "#8a3338",
    "Kingdom of Naples": "#624c6e",
    "Este domains": "#173028",
    "Republic of Genoa": "#cacac6",
}
for year in (1402, 1454, 1529):
    snapshot = json.loads((root / f"data/{year}/territories.geojson").read_text())
    palette = {f["properties"]["name"]: f["properties"]["color"] for f in snapshot["features"]}
    assert len(set(palette.values())) == len(palette), year
    expected = major_colors
    if year == 1402:
        expected = {**major_colors, "Duchy of Milan and Visconti holdings": major_colors["Duchy of Milan"]}
        expected = {name: expected[name] for name in palette if name in expected}
        assert len(expected) == 4
    if year == 1454:
        expected = {name: color for name, color in major_colors.items() if name != "Este domains"}
        expected["Este domains · Ferrara, Modena and Reggio"] = major_colors["Este domains"]
    for name, color in expected.items():
        assert palette[name] == color, (year, name)

for state in states:
    props = state["properties"]
    assert props["region"] and props["type"]
    seats = [c for c in cities if c["properties"]["name"] == props["seat"]]
    assert len(seats) == 1 and seats[0]["properties"]["state"] == props["name"]
    assert seats[0]["properties"]["wikipedia"]
supported = json.loads((root / "data/1454/supported.geojson").read_text())
for point in supported["geometry"]["coordinates"]:
    for state in ["Duchy of Milan", "Republic of Venice"]:
        assert any(point in ring for poly in areas[state] for ring in poly)
for city in cities:
    if city["properties"]["major"]:
        assert city["properties"]["wikipedia"]
    point = city["geometry"]["coordinates"]
    owners = [name for name, area in areas.items() if covers(point, area)]
    # The residence lies beyond the partial Tyrol outline.
    if city["properties"]["name"] == "Innsbruck":
        assert not owners and city["properties"]["state"] == "County of Tyrol"
    else:
        assert owners == [city["properties"]["state"]], (city["properties"]["name"], owners)

# Interior points only. Tests require one owner, including within enclaves.
points = {f["properties"]["name"]: f["geometry"]["coordinates"] for f in features("cities")}
points.update({
    "Asola": (10.41, 45.22), "Lonato": (10.48, 45.46),
    "Peschiera": (10.69, 45.44), "Corsica": (9.1, 42.2),
    "Elba": (10.26, 42.78), "Pontecorvo": (13.66, 41.45),
})
controls = {
    "Lordship of Carpi": ["Carpi"],
    "Lordship of Mirandola": ["Mirandola"],
    "Republic of San Marino": ["San Marino"],
    "County of Asti": ["Asti"],
    "Marquisate of Montferrat": ["Casale Monferrato", "Acqui"],
    "Marquisate of Saluzzo": ["Saluzzo"],
    "Republic of Venice": ["Asola", "Lonato", "Peschiera", "Crema", "Ravenna", "Bergamo", "Brescia"],
    "Duchy of Milan": ["Lodi", "Cremona", "Parma", "Pontremoli"],
    "Este domains · Ferrara, Modena and Reggio": ["Rovigo", "Ferrara", "Modena"],
    "Malaspina lands · Lunigiana and Massa": ["Massa"],
    "Republic of Genoa": ["Genoa", "Corsica"],
    "Lordship of Piombino": ["Elba"],
    "Republic of Florence": ["Pisa", "Arezzo", "Cortona", "Montepulciano"],
    "Republic of Siena": ["Siena", "Grosseto"],
    "Papal States": ["Rome", "Ascoli Piceno", "Benevento", "Pontecorvo"],
    "Kingdom of Naples": ["L’Aquila", "Teramo", "Sora", "Naples"],
}
for owner, places in controls.items():
    for place in places:
        matches = [name for name, area in areas.items() if covers(points[place], area)]
        assert matches == [owner], (place, matches)
print("Settlements, region colours and historical control points passed.")
