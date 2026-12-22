# Carte Italia maintainer guide

## Read the historical evidence

The 1454 tab contains the main political reconstruction. The 1402 dataset and timeline remain in the repository while that view is disabled. The date buttons in index.html determine the available views. The 1529 tab covers the Peace of Cambrai and 30 jurisdictions or groups of holdings and 206 settlements. The 1529 audit records the evidence for each jurisdiction, how the Po segments were revised, and which frontiers remain uncertain. Approximate borders and omissions are documented in the source register. Event names, dates, coordinates and links are in the timeline dataset. [Timeline data](data/timeline.json) · [1529 historical audit](data/1529/AUDIT.md)

Date tabs keep one Leaflet map and load political data on demand. Visibility follows the region identifiers shared across years. When any current region is hidden, only currently visible regions carry forward, and newly available regions start hidden. When all current regions are visible, the destination starts fully visible.

The main map of *Italy 1454 after the Peace of Lodi* (Plate 68) guides the reconstruction alongside the [Touring Club Italiano map of 1454](https://commons.wikimedia.org/wiki/File:Map_Italy_in_1454-_Touring_Club_Italiano_CART-TRC-46.jpg). Plate 68’s Church inset depicts about 1430, and its Florentine inset spans several centuries. Dated local histories help resolve which holdings belong in 1454.

| Map symbol | Meaning |
| --- | --- |
| Black line with a white centre | A political border or seacoast. Inland lakes receive a line where a mapped political frontier runs along or through them. |
| ■ | The selected governing seat. Some rulers travelled or held several territories. Innsbruck represents Tyrol even though it lies outside the partial outline shown. |
| Uncoloured land | Areas outside the selectable states. These include independent Finale and Habsburg Pordenone. |

Coastal strokes smooth small bends at screen scale. The Venetian Lagoon is shown as a continuous political area with a generalized edge along its seaward barrier. Inland lakes wholly enclosed by one state are included in its selectable area. Lesina and Varano in Naples are treated similarly across their narrow sea inlets. Water remains visible on the basemaps. The source GeoJSON retains the physical shores and lake outlines. Town records can establish who held neighbouring settlements while leaving the route between them uncertain. The source register records those limits.

Use orange for Florence, blue for Milan, yellow for the Papal States, red for Venice, muted purple for Naples, green for the Este domains and white for Genoa. Use dark shades, with the deep green used by the earlier Este palette. Keep those colours consistent across dates. Use related shades for documented ties and distinguish neighbouring states. For example, 1454 papal fiefs use lighter yellows and the crowns held by Charles V in 1529 use distinct purples.

### Where authority was divided

- **Crema** belonged to Venice. Milanese control of Treviglio and Caravaggio helps explain why Crema appears separate from the rest of Venice.
- **Papal States** shows nominal authority. Alfonso governed Benevento as papal vicar. Both atlases mark Pontecorvo as papal, although its [town history](https://en.wikipedia.org/wiki/Pontecorvo) dates submission to 1463.
- **Lucca and Siena** list the governing institutions because the individual magistrates serving that day remain unverified. **Massa** represents several Malaspina fiefs with different rulers.
- **Mirandola** follows the biographies of [Francesco III](https://it.wikipedia.org/wiki/Francesco_III_Pico) and [Gianfrancesco I](https://it.wikipedia.org/wiki/Gianfrancesco_I_Pico), which describe shared rule. The [English succession list](https://en.wikipedia.org/wiki/Duchy_of_Mirandola) lists Francesco alone.

The source register records regional uncertainties, omitted holdings and the use of terrain and rivers. It identifies Italian sources retained for specific dates or details. [Source register](data/sources.json) Modern administrative boundaries played no part in drawing the historical frontiers.

## Maintain the atlas

[Leaflet](https://leafletjs.com/) renders the map. [The JavaScript modules](js/) handle layers, borders, controls and search. Historical data lives in [data/1454](data/1454/) independently of the renderer. Geographic coordinates use WGS84 in longitude, latitude order.

| Editing | Source files |
| --- | --- |
| Rulers and historical summaries | [profiles.json](data/1454/profiles.json), keyed by region |
| Cities, state membership and links | [cities.geojson](data/1454/cities.geojson) |
| Shared mainland frontiers and the supported Adda segment | [frontiers.geojson](data/1454/frontiers.geojson) and [supported.geojson](data/1454/supported.geojson) |
| State metadata, island assignments and physical shores | [territories.geojson](data/1454/territories.geojson) and [context.geojson](data/1454/context.geojson) |

The original v0.4.0 map had overlapping polygons, displaced islands and offshore city markers. The current data retains its 173 settlement names and prominence flags, corrects 17 positions and adds Chambéry and Innsbruck. The mainland now uses 69 shared frontier lines. Preserve source citations and keep original reference images and prototypes out of the repository.

### Update the data

1. Record evidence and uncertainties in [data/sources.json](data/sources.json). Keep each governing seat linked to a settlement in its state.
2. For mainland changes, edit each shared line once. Join endpoints at common junctions or extend them into water. Review the assignment points in [the rebuild tool](tools/rebuild-1454.py) for new enclaves. Run `python3 tools/rebuild-1454.py` with Shapely 2.1+ and GEOS 3.12+. This regenerates territorial and surrounding polygons while retaining physical shores and offshore holdings.
3. After changing profiles or geographic data, regenerate both browser files with Node.js and the Shapely and GEOS versions above. The packer uses [lagoon-areas.geojson](data/1454/lagoon-areas.geojson) and encloses eligible lakes in the political coverage.

```sh
npm install --prefix .local-gis --no-save --ignore-scripts topojson-server@3.0.1 topojson-client@3.1.0
NODE_PATH=.local-gis/node_modules node tools/pack-map.cjs
NODE_PATH=.local-gis/node_modules node tools/pack-map.cjs --year=1529
```

Commit the edited sources together with `atlas.topojson` and `map.gz`. Browsers stream the compressed bundle or fall back to the uncompressed atlas and cities. Both paths include the profiles. The 1454 packing command also writes the shared physical coastline. Both dates use this same asset and its outlines, independently of the political borders.

For another year, create a sibling directory under `data/`, register the sources and update the packer, map date, page text and preloads together. Review date-specific tests and reconstruction rules before reusing them.

### Verify and publish

Use Python 3.10+ for the checks below. The geometry checks require the Shapely and GEOS versions above. The browser test requires Python Playwright, Chromium at `/usr/bin/chromium` and a local server running in another terminal. See the [local setup](README.md#run-locally).

```sh
python3 tests/check_data.py
python3 tests/check_borders.py
python3 tools/rebuild-1454.py --check
NODE_PATH=.local-gis/node_modules node tools/pack-map.cjs --check
NODE_PATH=.local-gis/node_modules node tools/pack-map.cjs --year=1529 --check
python3 tests/smoke.py http://127.0.0.1:3001/
```

The checks cover settlement membership, profiles, shared edges, selected historical localities, generated files and desktop and mobile interactions. Street tiles are simulated. The locality checks cannot establish exact boundaries between documented places.

GitHub Pages publishes the root of `main`. Keep asset paths relative so the site works both on its custom domain and under a GitHub Pages project path. Follow [AGENTS.md](AGENTS.md) for release numbering and update versioned asset URLs together. After publishing, verify a city search and the compressed map request on the live site.

## Credits and reuse

Keep geographic attribution visible and retain the notices for redistributed code and data.

- **Shorelines and rivers** come from [GSHHG 2.3.6](https://www.soest.hawaii.edu/pwessel/gshhg/) by Paul Wessel and Walter H. F. Smith, via basemap-data-hires 2.0.0. Modified GIS layers and their packed equivalents are provided under [LGPL-3.0-or-later](vendor/gshhg/COPYING.LESSER). See the [GPL terms](vendor/gshhg/COPYING) and the editable GeoJSON above.
- **Settlement corrections** use [GeoNames](https://www.geonames.org/) via all-the-cities 3.1.0 under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **Terrain** derives from [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/). See the [terrain provider credits](data/terrain.txt).
- **OpenStreetMap basemaps** use [OpenFreeMap](https://openfreemap.org/), [OpenMapTiles](https://openmaptiles.org/) and [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
- **Satellite imagery** uses Esri World Imagery with provider credits on the map. See the [World Imagery service](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer).
- **Bundled software** includes [Leaflet 1.9.4](vendor/leaflet/LICENSE), [TopoJSON client 3.1.0](vendor/topojson/LICENSE) and the [vector tile decoder](vendor/vector/LICENSES.txt).
