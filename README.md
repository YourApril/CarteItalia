# Carte Italia

An interactive historical atlas of Italy at the **Peace of Lodi, 9 April 1454**. Explore 26 political regions and 175 settlements, see who governed each state and follow the evidence behind its borders.

**[Open the atlas](https://yourapril.github.io/CarteItalia/)** · [Historical sources](data/sources.json) · [State profiles](data/1454/profiles.json) · v1.3.12

## Start with Milan and Florence

1. Open **States**, choose **Hide all**, then tick **Milan** and **Florence**. The other territories and their cities disappear.
2. Select Milan on the map to read how Francesco Sforza secured recognition as duke. Select Florence to see how Cosimo de’ Medici exercised power through a republic.
3. Switch to **City states** to compare the two governing seats. Return to **Territories** and choose **Show all** in the state list to restore the full political map.

## Explore the map

| To… | Use… |
| --- | --- |
| Find a place | Search **States** for part of a city or state name. Selecting a result reveals the state even if you previously hid it. |
| Browse the list | Sort by **Name A–Z** or **State type**. The Republic of Venice appears under V. Select a name to focus the map or use its checkbox to change visibility. |
| See who governed | Click a territory, capital square or city marker to open its profile at the top of **States**. Each profile gives the office, ruler or governing body, governing seat and a historical source. Major cities and seats also link to Wikipedia. |
| Control city labels | In **Territories**, cities appear at zoom 8. Under **Layers**, choose **Show only capital cities** or **Show all city names** to override automatic labels. Both respect hidden states. |
| See the landscape | Adjust **Territory opacity** in **Layers**. Choose **OpenStreetMap · terrain without roads** for water and land cover. Shaded relief, coastlines only, label-free satellite imagery, and two label-free street styles are also available. |
| Move around | Drag to pan. Pinch, scroll or use the zoom slider and buttons. **Reset view** restores the starting extent for the current mode and keeps your filters. |

Scroll inside the profile for longer notes. Use **×** to dismiss it, or collapse the sidebar to keep your selection while viewing the map.

The OpenStreetMap terrain style draws water, waterways and land cover from OpenFreeMap vector tiles. It omits transportation, buildings and labels. The default shaded relief and coastline layers load from the site itself. The satellite layer uses Esri World Imagery and loads only when selected. If either provider’s tiles fail, the atlas returns to shaded relief.

The map opens over Italy. You can pan across Europe, North Africa and western Asia, roughly 18°–72° N and 32° W–62° E. OpenStreetMap and satellite imagery cover this wider view. The local shaded relief and coastlines cover Italy and parts of the surrounding region.

## Read the historical evidence

The atlas covers one date. The main map of *Italy 1454 after the Peace of Lodi* (Plate 68) guides the reconstruction alongside the [Touring Club Italiano map of 1454](https://commons.wikimedia.org/wiki/File:Map_Italy_in_1454-_Touring_Club_Italiano_CART-TRC-46.jpg). Plate 68’s Church inset depicts about 1430, and its Florentine inset spans several centuries. Dated local histories help resolve which holdings belong in 1454.

| Map symbol | Meaning |
| --- | --- |
| Black line with a white centre | A political border or shoreline. Solid styling applies regardless of historical certainty. |
| ■ | The selected governing seat. Some rulers travelled or held several territories. Innsbruck represents Tyrol even though it lies outside the partial outline shown. |
| Uncoloured land | Areas outside the selectable states. These include independent Finale and Habsburg Pordenone. |

Coastal strokes smooth small bends at screen scale. The Venetian Lagoon is shown as a continuous political area with a generalized edge along its seaward barrier. Inland lakes wholly enclosed by one state are included in its selectable area. Lesina and Varano in Naples are treated similarly across their narrow sea inlets. Water remains visible on the basemaps. The source GeoJSON retains the physical shores and lake outlines. Town records can establish who held neighbouring settlements while leaving the route between them uncertain. The source register records those limits.

The political palette uses deep blue, burgundy, antique gold, forest green and ivory. Nearby shades distinguish neighbouring states.

### Where authority was divided

- **Crema** belonged to Venice. Milanese control of Treviglio and Caravaggio helps explain why Crema appears separate from the rest of Venice.
- **Papal States** shows nominal authority. Alfonso governed Benevento as papal vicar. Both atlases mark Pontecorvo as papal, although its [town history](https://en.wikipedia.org/wiki/Pontecorvo) dates submission to 1463.
- **Lucca and Siena** list the governing institutions because the individual magistrates serving that day remain unverified. **Massa** represents several Malaspina fiefs with different rulers.
- **Mirandola** follows the biographies of [Francesco III](https://it.wikipedia.org/wiki/Francesco_III_Pico) and [Gianfrancesco I](https://it.wikipedia.org/wiki/Gianfrancesco_I_Pico), which describe shared rule. The [English succession list](https://en.wikipedia.org/wiki/Duchy_of_Mirandola) lists Francesco alone.

The [source register](data/sources.json) records regional uncertainties, omitted holdings and the use of terrain and rivers. Modern administrative boundaries played no part in drawing the historical frontiers.

## Run locally

From the repository root, start a static server with Python 3.

```sh
python3 -m http.server 3001 --bind 127.0.0.1
```

Open [localhost on port 3001](http://127.0.0.1:3001/). Opening `index.html` directly can block JavaScript modules and data requests. Running the site requires no build, API key or application server.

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
```

Commit the edited sources together with `atlas.topojson` and `map.gz`. Browsers stream the compressed bundle or fall back to the uncompressed atlas and cities. Both paths include the profiles.

For another year, create a sibling directory under `data/`, register the sources and update the packer, map date, page text and preloads together. Review date-specific tests and reconstruction rules before reusing them.

### Verify and publish

Use Python 3.10+ for the checks below. The geometry checks require the Shapely and GEOS versions above. The browser test requires Python Playwright, Chromium at `/usr/bin/chromium` and the local server running in another terminal.

```sh
python3 tests/check_data.py
python3 tests/check_borders.py
python3 tools/rebuild-1454.py --check
NODE_PATH=.local-gis/node_modules node tools/pack-map.cjs --check
python3 tests/smoke.py http://127.0.0.1:3001/
```

The checks cover settlement membership, profiles, shared edges, selected historical localities, generated files and desktop and mobile interactions. Street tiles are simulated. The locality checks cannot establish exact boundaries between documented places.

GitHub Pages publishes the root of `main`. Keep asset paths relative to support the `/CarteItalia/` project URL. Follow [AGENTS.md](AGENTS.md) for release numbering and update versioned asset URLs together. After publishing, verify a city search and the compressed map request on the live site.

## Credits and reuse

Keep geographic attribution visible and retain the notices for redistributed code and data.

- **Shorelines and rivers** come from [GSHHG 2.3.6](https://www.soest.hawaii.edu/pwessel/gshhg/) by Paul Wessel and Walter H. F. Smith, via basemap-data-hires 2.0.0. Modified GIS layers and their packed equivalents are provided under [LGPL-3.0-or-later](vendor/gshhg/COPYING.LESSER). See the [GPL terms](vendor/gshhg/COPYING) and the editable GeoJSON above.
- **Settlement corrections** use [GeoNames](https://www.geonames.org/) via all-the-cities 3.1.0 under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **Terrain** derives from [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/). See the [terrain provider credits](data/terrain.txt).
- **OpenStreetMap basemaps** use [OpenFreeMap](https://openfreemap.org/), [OpenMapTiles](https://openmaptiles.org/) and [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
- **Satellite imagery** uses Esri World Imagery with provider credits on the map. See the [World Imagery service](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer).
- **Bundled software** includes [Leaflet 1.9.4](vendor/leaflet/LICENSE), [TopoJSON client 3.1.0](vendor/topojson/LICENSE) and the [vector tile decoder](vendor/vector/LICENSES.txt).
