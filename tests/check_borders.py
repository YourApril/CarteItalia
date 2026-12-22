"""Validate geometry and shared edges with Shapely 2.1+ and GEOS 3.12+."""
import json
import subprocess
import sys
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

# Interior locality checks supplement the atlas markers. These are tests of
# political affiliation, not surveyed coordinates of boundary monuments.
by_region = {f["properties"]["region"]: regions[f["properties"]["name"]] for f in features}
checks = {
    "Savoy": {"Nice": (7.264, 43.71)},
    "Milan": {
        "Treviglio": (9.59, 45.52), "Caravaggio": (9.64, 45.50),
        "Bellinzona": (8.96, 46.19), "Bormio": (10.37, 46.47),
        "Sondrio": (9.87, 46.17), "Domodossola": (8.29, 46.11),
    },
    "Venice": {
        "Valeggio": (10.78, 45.35), "Monfalcone": (13.54, 45.807),
        "Pola": (13.85, 44.87), "Capodistria": (13.76, 45.55),
    },
    "Mantua": {"Castel Goffredo": (10.47, 45.297)},
    "Florence": {
        "Sansepolcro": (12.14, 43.57), "Montecarlo": (10.67, 43.85),
        "Barga": (10.485, 44.074), "Modigliana": (11.793, 44.15),
        "Castrocaro": (11.95, 44.17), "Galeata": (11.91, 43.995),
        "Badia Tedalda": (12.19, 43.714), "Premilcuore": (11.84, 43.98),
    },
    "Siena": {"Lucignano": (11.747, 43.275), "Chiusi": (11.95, 43.018)},
    "Lucca": {"Castiglione di Garfagnana": (10.412, 44.15)},
    "Ferrara, Modena and Reggio": {"Castelnuovo di Garfagnana": (10.41, 44.11)},
    "Urbino": {"San Leo": (12.343, 43.895)},
    "Rimini": {"Fano": (12.984, 43.843), "Senigallia": (13.216, 43.716)},
    "San Marino": {"Chiesanuova": (12.42085, 43.90447)},
    "Papal States": {
        "Ceprano": (13.53, 41.546), "Arquata del Tronto": (13.293, 42.773),
        "Santa Sofia": (11.91, 43.95), "Pesaro": (12.875, 43.914),
    },
    "Naples": {
        "Amatrice": (13.288, 42.63), "Cittaducale": (13.027, 42.388),
        "Leonessa": (12.96, 42.565), "Fondi": (13.426, 41.355),
    },
    None: {
        "Finalborgo": (8.292, 44.17), "Pordenone": (12.66, 45.957),
        "Pazin": (13.86, 45.24), "Gorizia": (13.62, 45.94),
        "Trieste": (13.78, 45.64),
    },
}
for region, places in checks.items():
    area = context if region is None else by_region[region]
    for place, point in places.items():
        assert area.contains(shapely.Point(point)), (place, region)
for addition in [(12.45556, 43.91056), (12.49833, 43.92556), (12.48444, 43.90889), (12.48, 43.97)]:
    assert not by_region["San Marino"].covers(shapely.Point(addition))
for region, a, b in [
    ("Venice", (9.687, 45.363), (9.695, 45.7)),
    ("Florence", (10.485, 44.074), (11.25, 43.77)),
    ("Rimini", (12.984, 43.843), (12.541, 44.067)),
]:
    # Both points must be held, in separate connected components.
    def component(point):
        return next(i for i, g in enumerate(by_region[region].geoms)
                    if g.contains(shapely.Point(point)))
    assert component(a) != component(b), region
print(f"Checked {sum(map(len, checks.values()))} localities, pre-1463 San Marino and detached holdings.")


# The politically assigned water must still be water on the physical basemap.
project = path.parents[2]
display = json.loads(subprocess.check_output([
    sys.executable, project / "tools/political-water.py", path.parent,
]))
political = {
    f["properties"].get("region"): shape(f["geometry"]) for f in display["features"]
}
physical = shape(display["land"])
for region, coords in [
    ("Venice", (12.30, 45.335)),
    ("Naples", (15.40, 41.887)),   # Lesina
    ("Naples", (15.73, 41.88)),    # Varano
    ("Milan", (9.27, 46.0)),      # Como
    ("Papal States", (12.11, 43.13)),  # Trasimeno
]:
    point = shapely.Point(coords)
    assert political[region].contains(point) and not physical.covers(point), coords

for coords in [(10.67, 45.65), (12.44, 45.30)]:  # Shared Garda and open Adriatic
    assert not any(area.covers(shapely.Point(coords)) for area in political.values())
for coords in [(14.795, 41.13), (13.66, 41.45)]:  # Benevento and Pontecorvo
    point = shapely.Point(coords)
    assert political["Papal States"].contains(point) and not political["Naples"].covers(point)

# Validate the partial 1402 reconstruction and its key political distinctions.
early_features = json.loads((path.parents[1] / "1402/territories.geojson").read_text())["features"]
early = {f["properties"]["name"]: shape(f["geometry"]) for f in early_features}
assert all(shapely.is_valid(list(early.values())))
assert shapely.coverage_is_valid(list(early.values()), gap_width=0.00001)
for region, coords in [
    ("Duchy of Milan and Visconti holdings", (11.34, 44.50)),  # Bologna
    ("Duchy of Milan and Visconti holdings", (10.40, 43.72)),  # Pisa
    ("Duchy of Milan and Visconti holdings", (11.33, 43.32)),  # Siena
    ("Republic of Venice", (12.16, 45.67)),  # Treviso
    ("Lordship of Padua", (11.88, 45.41)),
    ("Lordship of Lucca", (10.50, 43.84)),
    ("Republic of Florence", (11.25, 43.77)),
    ("Kingdom of Naples", (14.25, 40.85)),
    ("Kingdom of Sicily", (13.35, 38.12)),  # Palermo
]:
    assert early[region].covers(shapely.Point(coords)), (region, coords)

# The Cambrai overlay separates acquisitions shown in different phases on the source map.
late_features = json.loads((path.parents[1] / "1529/territories.geojson").read_text())["features"]
late = {f["properties"]["name"]: shape(f["geometry"]) for f in late_features}
assert all(shapely.is_valid(list(late.values())))
late_context = shape(json.loads((path.parents[1] / "1529/context.geojson").read_text()))
assert shapely.coverage_is_valid([*late.values(), late_context], gap_width=0.00001)
for name, region, coords in [
    ("Cremona", "Duchy of Milan", (10.02, 45.13)),
    ("Rovigo", "Republic of Venice", (11.79, 45.07)),
    ("Parma", "Papal States", (10.33, 44.80)),
    ("Piacenza", "Papal States", (9.69, 45.05)),
    ("Ravenna", "Papal States", (12.20, 44.416)),
    ("Cervia", "Papal States", (12.35, 44.26)),
    ("Bologna", "Papal States", (11.34, 44.50)),
    ("Senigallia", "Duchy of Urbino", (13.216, 43.715)),
    ("Reggio", "Este domains", (10.63, 44.70)),
    ("Novi", "Republic of Genoa", (8.786, 44.761)),
    ("Gavi", "Republic of Genoa", (8.802, 44.688)),
    ("Bobbio", "March of Bobbio", (9.386, 44.769)),
    ("Ottone", "Ottone and upper Trebbia fiefs", (9.331, 44.624)),
    ("Bardi", "Landi fiefs", (9.73, 44.63)),
    ("Compiano", "Landi fiefs", (9.66, 44.50)),
    ("Torriglia", "Fieschi fiefs", (9.158, 44.52)),
    ("Santo Stefano d’Aveto", "Fieschi fiefs", (9.451, 44.547)),
    ("Borgo Val di Taro", "Fieschi fiefs", (9.769, 44.489)),
    ("Pontremoli", "Duchy of Milan", (9.883, 44.376)),
    ("Savona", "Republic of Genoa", (8.48, 44.31)),
    ("Siena", "Republic of Siena", (11.33, 43.32)),
    ("Pietrasanta", "Republic of Florence", (10.229, 43.958)),
    ("Guastalla", "County of Guastalla", (10.65, 44.92)),
    ("Alba", "Marquisate of Montferrat", (8.035, 44.70)),
    ("Carmagnola", "Marquisate of Saluzzo", (7.721, 44.845)),
    ("Rovereto", "County of Tyrol", (11.044, 45.887)),
    ("Riva del Garda", "Prince-Bishopric of Trent", (10.841, 45.886)),
    ("Gubbio", "Duchy of Urbino", (12.57239, 43.35232)),
    ("Fano", "Papal States", (13.02, 43.84)),
    ("Mdina", "Kingdom of Sicily", (14.402, 35.886)),
    ("Gozo", "Kingdom of Sicily", (14.239, 36.044)),
    ("Fiorentino", "Republic of San Marino", (12.457, 43.911)),
    ("Montegiardino", "Republic of San Marino", (12.486, 43.908)),
    ("Serravalle", "Republic of San Marino", (12.48, 43.969)),
    ("Faetano", "Republic of San Marino", (12.498, 43.927)),
    ("Po north bank by Piacenza", "Duchy of Milan", (9.68, 45.10)),
    ("Po south bank by Piacenza", "Papal States", (9.694, 45.052)),
    ("Po north bank in Polesine", "Republic of Venice", (11.6, 44.90)),
    ("Po south bank in Polesine", "Este domains", (11.6, 44.88)),
    ("Florence", "Republic of Florence", (11.25, 43.77)),
]:
    assert late[region].covers(shapely.Point(coords)), name

for name, coordinates in [
    ("Bellinzona", (9.02, 46.19)),
    ("Sondrio", (9.87, 46.17)),
    ("Bormio", (10.37, 46.47)),
    ("Chiavenna", (9.40, 46.32)),
    ("Serravalle Scrivia", (8.857, 44.722)),
]:
    assert late_context.covers(shapely.Point(coordinates)), name

late_profiles = json.loads((path.parents[1] / "1529/profiles.json").read_text())
late_cities = json.loads((path.parents[1] / "1529/cities.geojson").read_text())["features"]
assert set(late_profiles) == {f["properties"]["region"] for f in late_features}
settlement_index = {f["properties"]["name"]: f["properties"] for f in late_cities}
assert len(settlement_index) == len(late_cities)
for f in late_features:
    properties = f["properties"]
    assert settlement_index[properties["seat"]]["state"] == properties["name"], properties
for name, state in [
    ("Carpi", "Este domains"),
    ("Asti", "County of Asti"),
    ("Camerino", "Duchy of Camerino"),
    ("Pesaro", "Duchy of Urbino"),
    ("Senigallia", "Duchy of Urbino"),
    ("Santa Fiora", "County of Santa Fiora"),
]:
    assert settlement_index[name]["state"] == state, name
