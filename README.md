# Carte Italia v1.3.0

Explore the political geography of Italy after the Peace of Lodi in 1454 while reading Renaissance history. The atlas overlays 26 historical regions and 175 settlements on a local vector basemap.

## Run locally

From the repository root, run the following command with Python 3.

```sh
python3 -m http.server 3001 --bind 127.0.0.1
```

Open the server root on port 3001 in a modern browser. ES modules and GeoJSON fetches need HTTP. Opening index.html directly from disk can fail. The site has no build, backend, account or API key. Leaflet is included locally. The default terrain and coastline maps work without external requests. Optional street maps request vector tiles from OpenFreeMap only when selected.

The atlas draws beyond the visible map so short pans can reuse existing paths. The browser loads the street renderer on demand and uses a worker to draw tiles when OffscreenCanvas is available.

## Explore the map

- Click any coloured territory or city to see who governed on **9 April 1454**, the governing seat and a short state history. The historical source link opens the supporting ruler or government entry. State search and the States list open the same profile.
- Drag to pan. Use the wheel, pinch, zoom buttons or slider to change scale. Reset restores the current mode’s starting extent.
- Open **States** on the right. Sort by region name or political type. Venice appears under V. Select a name to focus the map, or use the checkbox to control visibility. The panel starts collapsed on smaller screens.
- Choose **Hide all**, then tick Milan and Florence to compare them. Hidden states and their cities stay hidden when changing modes or showing all labels. Selecting a search result or focusing a state explicitly reveals it.
- **Territories** displays political areas. City markers appear at zoom 8. In **Layers**, choose **Show only capital cities** to keep territories visible and show their seats at every zoom. This option and **Show all city names** are mutually exclusive. Searching for a non-capital turns off the capital filter.
- **Layers → Base map** offers terrain, plain coastlines and two label-free OpenStreetMap styles. These show modern geography and roads for context. The historical overlays keep their own shoreline geometry and may differ at high zoom. If a street tile fails the atlas returns to local terrain.
- **City states** removes the polygons and shows only each enabled region’s governing seat. Stars identify seats in both modes. Crowded labels yield to nearby markers until you zoom in. Click a marker for details. Major cities and seats link to Wikipedia.
- Search by part of a city or state name. Selecting a non-seat settlement in City states switches to Territories.

### Rulers on the day of the peace

The [state profiles](data/1454/profiles.json) distinguish hereditary rulers, elected officeholders and effective political leaders. Florence identifies Cosimo de’ Medici and explains the Signoria’s formal authority. Lucca and Siena list the governing bodies because the individual magistrates serving that day have not been verified. The Malaspina profile identifies the lord of Massa within a region of separate fiefs.

The Italian biographies of [Francesco III](https://it.wikipedia.org/wiki/Francesco_III_Pico) and [Gianfrancesco I](https://it.wikipedia.org/wiki/Gianfrancesco_I_Pico) describe shared rule at Mirandola in 1451–56. The [English dynastic list](https://en.wikipedia.org/wiki/Duchy_of_Mirandola) instead lists Francesco alone. The profile follows the biographies.

### Governing seats

The atlas uses one representative seat per region, including monarchies and grouped domains. Chambéry represents Savoy in 1454. Innsbruck was the Tyrolean governing residence from 1420, while Meran remained the formal capital. Innsbruck lies beyond the partial Tyrol polygon. Ferrara represents the combined Este domains and Massa represents the grouped Malaspina lands. These choices simplify divided jurisdictions.

## Historical interpretation

The Peace of Lodi atlas plate (68) and [Touring Club Italiano map of 1454](https://commons.wikimedia.org/wiki/File:Map_Italy_in_1454-_Touring_Club_Italiano_CART-TRC-46.jpg) guide this reconstruction. The [source register](data/sources.json) records the evidence behind individual decisions. The additional maps of 1494 and 1499 help locate places, but political control changed in the intervening decades.

### Reconstructing the mainland in v1.2.0

The new layer replaces the previous mainland political polygons. It uses 69 named frontier lines. The main map on Plate 68 shows Italy in 1454. The inset about the Church depicts **c. 1430**, and the Florentine inset combines acquisitions across centuries. The reconstruction uses dated local histories to check which places belonged together in 1454. The [source register](data/sources.json) records those decisions.

| Area | Interpretation |
| --- | --- |
| Lombardy | Milan holds Treviglio and Caravaggio between Venetian Bergamo and detached Crema. Castel Goffredo is grouped with Mantua, while nearby Asola is Venetian. |
| Liguria and Friuli | Finale and Pordenone remain uncoloured. Finale had regained independence from Genoa, and Pordenone was a Habsburg enclave. |
| Tuscany | Florentine Barga and Luccan Castiglione sit in the Este lands around Castelnuovo. Florence extends across the Apennines to Castrocaro and Galeata. Santa Sofia is excluded. Lucignano is Sienese. |
| Romagna and the Marche | San Marino includes Chiesanuova and excludes the 1463 additions. San Leo is with Urbino. Rimini includes detached Fano and Senigallia. Sforza Pesaro remains in the broader papal grouping. |
| Southern frontier | Amatrice, Leonessa and Cittaducale are on the Neapolitan side. The coastal limit near Terracina and both papal claims within Naples remain uncertain. |

**Limits of precision.** The atlases establish regional relationships. They cannot resolve field boundaries or every overlapping right. The linework is a manual interpretation in geographic coordinates. In mountain corridors, selected passes and settlement anchors constrain traces that favour high ground in the terrain data. River sections use modern hydrography as a guide. The uncoloured exterior includes areas beyond the scope of the plate. Offshore island assignments and the physical land mask carry forward from v1.1.0. No modern administrative boundaries were used.

### Reading the v1.2.0 layer

**Solid lines** mark physical shorelines and the documented Milan–Venice frontier along a section of the Adda. **Dotted lines** mark other political frontiers with uncertain alignments. Even where the treaty names a river, its exact course in 1454 is uncertain. The Milan–Venice boundary follows a more detailed section of the Adda near Cassano. Changes to the Po delta, reclamation and coastal development limit how closely these shores represent 1454.

The state colours are interpretive. Venice draws on the red field of the Lion of Saint Mark, Florence on its red lily, Genoa and Savoy on their red and white crosses, Milan on the blue Visconti serpent and the Papal States on the gold key. Naples and Sicily use different shades from the Aragonese red and gold palette. Smaller regions use contrasting colours. The hues do not claim to reproduce official flags.

The basemap combines the state polygons and surrounding land using the same shoreline coordinates. Ischia, Procida and Capri are separate parts of Naples. The 173 original settlement names and major flags remain. Chambéry and Innsbruck are additional GeoNames points. Seventeen offshore markers now use GeoNames coordinates. The state attached to each city determines visibility.

### What changed in v0.6.0

- The v0.4.0 prototype and v0.5.0 release contained overlapping shapes, self-intersections and displaced fragments. The v0.6.0 layer rounded bends between approximate atlas control points and clipped adjacent territories against one another. The v1.2.0 reconstruction supersedes that method. Neighbours share the same vertices. Smoothing adds no historical precision.
- The [Treaty of Lodi](https://en.wikipedia.org/wiki/Treaty_of_Lodi) places the Lombard frontier along the Adda and assigns Asola, Lonato and Peschiera to Venice. The line follows the general corridor, without tracing every river bend. Crema and Ravenna are Venetian. Rovigo remains with the Este domains until the later transfer in 1484. [Bernard Smith](https://www.bernardsmith.name/firenze_war/) provides context for the preceding war.
- The two parts of Montferrat flank Asti. The small lordships of Carpi and Mirandola and the enclave of San Marino have separate outlines. Malaspina lands around Massa and Lunigiana are grouped schematically. Genoa includes Corsica under the Bank of Saint George, and Piombino includes Elba. Naples no longer has stray holdings in Liguria and Piedmont.
- The Papal States layer follows the atlases’ nominal claims. Alfonso governed Benevento as papal vicar. Both plates identify Pontecorvo with the Church, although the [town history](https://en.wikipedia.org/wiki/Pontecorvo) dates submission to 1463. Treat that enclave as disputed. Some smaller fiefs are aggregated, and Venetian overseas possessions and minor islands are incomplete.

Modern administrative lines played no role in reconstructing political frontiers.

## Structure and extension

| Path | Responsibility |
| --- | --- |
| index.html and css/style.css | Page structure, responsive sidebar and map controls |
| js/map.js | Load the selected year, render GeoJSON, handle selection and legend |
| js/controls.js and js/search.js | State panel, sorting, zoom, label placement, layers and search |
| js/borders.js and data/1454/supported.geojson | Classify shared edges by confidence |
| data/relief.webp and data/terrain.txt | Label-free regional relief and provider credits |
| data/1454/frontiers.geojson | Editable mainland linework by sector and method, used only for maintenance |
| data/1454/territories.geojson | MultiPolygon features with region, type, seat, colour and accuracy |
| data/1454/profiles.json | Rulers, offices, brief histories and source links keyed by region |
| data/1454/cities.geojson | Point features with name, major, state and optional GeoNames ID |
| data/1454/context.geojson | Surrounding land outside selectable states |
| data/1454/atlas.topojson and map.gz | Generated shared geometry and compressed map bundle |
| data/sources.json | Sources and limitations by year, with paths relative to the repository root |

Coordinates use WGS84 longitude followed by latitude. The browser unpacks the local bundle using DecompressionStream, with a plain TopoJSON and GeoJSON fallback. Each territory retains its islands and rings as one feature. To add another snapshot, create the matching datasets under data/YYYY/, register its sources, and update the preload in index.html, the data directory in tools/pack-map.cjs, the year in js/map.js and the page title and historical context in index.html. Only 1454 is selectable in this release.

### Updating geographic files

Edit mainland political edges once in `data/1454/frontiers.geojson` using a GIS such as QGIS. Endpoints must meet at common junctions or extend into water. Run these commands with Shapely 2.1+ and GEOS 3.12+ before packing.

```sh
python3 tools/rebuild-1454.py
python3 tools/rebuild-1454.py --check
python3 tests/check_borders.py
```

The tool dissolves existing political polygons to recover the physical land mask, preserves islands and metadata, and partitions the mainland with the new lines. Settlement memberships and explicit points in the tool assign the resulting areas. Review these points for new enclaves. The check compares regenerated geometry with the stored data. Locality tests guard against regressions at specific places, including places used for reconstruction. They cannot measure error between those places.

Edit shorelines and island assignments in the territory and context files together. Neighbours must share vertices, including the edges of uncoloured land. Keep city state names synchronized with territory names. A seat must match one settlement in its state. Keep supported.geojson aligned with vertices on both sides of the Adda. After editing profiles.json or any source GeoJSON, run the maintainer commands below from the repository root. They require Node.js and regenerate both committed browser files. The packer embeds profiles in both files so selection needs no extra request. Running the website needs no compilation.

```sh
npm install --prefix .local-gis --no-save --ignore-scripts topojson-server@3.0.1 topojson-client@3.1.0
NODE_PATH=.local-gis/node_modules node tools/pack-map.cjs
NODE_PATH=.local-gis/node_modules node tools/pack-map.cjs --check
```

## Verification

Use Python 3.10 or newer. The first check needs only the standard library. The second needs Python Playwright, Chromium at /usr/bin/chromium and the local server above.

```sh
python3 tests/check_data.py
python3 tests/smoke.py http://127.0.0.1:3001/
```

The data check compares settlement names, major flags and coordinates against a reviewed digest. It also verifies city membership and distinct region colours. It checks ring closure and unique ownership at historical control points. For boundary edits also run `python3 tests/check_borders.py` with Shapely 2.1+ and GEOS 3.12+ to detect self-intersections, overlap, winding errors, narrow gaps and unmatched shared edges. The browser check exercises desktop and mobile layouts, both loading paths, offline default rendering, simulated street tiles and failure recovery, both map modes, links, sorting and filters.

## Publishing and credits

In GitHub Pages settings choose **Deploy from a branch**, then **main** and **/(root)** after merging. No compilation is needed. Keep relative asset paths so the site works under /CarteItalia/. Verify the compressed map request and a city search on the deployed site.

- Optional dark and light basemaps use [OpenFreeMap](https://openfreemap.org/) and [OpenMapTiles](https://openmaptiles.org/) with [OpenStreetMap data](https://www.openstreetmap.org/copyright). Keep attribution visible. The local [vector tile decoder](vendor/vector/LICENSES.txt) bundles the VectorTile and Pbf exports with esbuild in ESM format.
- [Mapzen terrain tiles](https://registry.opendata.aws/terrain-tiles/) provide modern, regional relief. See [terrain credits](data/terrain.txt). The fixed resolution softens at high zoom.
- Shorelines, lakes and the Adda segment derive from [GSHHG 2.3.6](https://www.soest.hawaii.edu/pwessel/gshhg/) via basemap-data-hires 2.0.0. Modified GIS layers and their packed equivalents are provided under LGPL-3.0-or-later. See [the licence](vendor/gshhg/COPYING.LESSER), [GPL terms](vendor/gshhg/COPYING) and [processing notes](data/sources.json). The editable source layers are the GeoJSON files.
- Corrected coordinates come from [GeoNames](https://www.geonames.org/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), via all-the-cities 3.1.0. Keep attribution for geographic data visible.
- Keep the [TopoJSON client 3.1.0 licence](vendor/topojson/LICENSE).
- Leaflet 1.9.4 comes from the official leaflet npm package. Retain its [BSD 2-Clause notice](vendor/leaflet/LICENSE).
