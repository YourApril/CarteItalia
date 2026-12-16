# CarteItalia v0.6.0

Explore the political geography of Italy after the Peace of Lodi in 1454 while reading Renaissance history. The atlas overlays 26 historical regions and 173 settlements on a modern OpenStreetMap basemap.

## Run locally

From the repository root, run the following command with Python 3.

```sh
python3 -m http.server 3001 --bind 127.0.0.1
```

Open the server root on port 3001 in a modern browser. ES modules and GeoJSON fetches need HTTP. Opening index.html directly from disk can fail. The site has no build, backend, account or API key. Leaflet is included locally. Modern tiles require HTTPS access to tile.openstreetmap.org. A warning appears if tiles fail and historical features remain interactive.

## Explore the map

- Drag to pan. Use the wheel, pinch, zoom buttons or slider to change scale. Reset closes the popup and restores the starting extent.
- Click a territory to highlight it or choose its colour in the legend to fit it in view. Adjust opacity to see the underlying geography.
- Click a settlement for its name. Major labels remain visible. Minor labels appear at zoom 8 or when you enable all labels.
- Search part of a city or state name and select a match to focus it. Search ignores case and shows up to 20 matches.
- On narrow screens scroll the panel above the map to reach the legend.

## Historical interpretation

The [supplied Peace of Lodi plate](references/Italy_1454_after_the_Peace_of_Lodi.jpg) and [Touring Club Italiano map of 1454](https://commons.wikimedia.org/wiki/File:Map_Italy_in_1454-_Touring_Club_Italiano_CART-TRC-46.jpg) guide this reconstruction. The [source register](data/sources.json) records the evidence behind individual decisions. The additional maps of 1494 and 1499 help locate places, but political control changed in the intervening decades.

### What changed in v0.6.0

- The [v0.4.0 prototype](archive/Italy_1454_v4.html) and v0.5.0 release contained overlapping shapes, self-intersections and displaced fragments. The revised layer uses approximate control points interpreted from the atlases, rounds bends and clips adjacent territories against one another. Neighbours share the same vertices. Smoothing adds no historical precision.
- The [Treaty of Lodi](https://en.wikipedia.org/wiki/Treaty_of_Lodi) places the Lombard frontier along the Adda and assigns Asola, Lonato and Peschiera to Venice. The line follows the general corridor, without tracing every river bend. Crema and Ravenna are Venetian. Rovigo remains with the Este domains until the later transfer in 1484. [Bernard Smith](https://www.bernardsmith.name/firenze_war/) provides context for the preceding war.
- The two parts of Montferrat flank Asti. The small lordships of Carpi and Mirandola and the enclave of San Marino have separate outlines. Malaspina lands around Massa and Lunigiana are grouped schematically. Genoa includes Corsica under the Bank of Saint George, and Piombino includes Elba. Naples no longer has stray holdings in Liguria and Piedmont.
- The Papal States layer follows the atlases’ nominal claims. Alfonso governed Benevento as papal vicar. Both plates identify Pontecorvo with the Church, although the [town history](https://en.wikipedia.org/wiki/Pontecorvo) dates submission to 1463. Treat that enclave as disputed. Some smaller fiefs are aggregated, and Venetian overseas possessions and minor islands are incomplete.

These are regional approximations for reading history. The coastline uses the public-domain Natural Earth 1:10 million land mask distributed in world-atlas 2.0.2. Modern shorelines differ from 1454, particularly around the Po delta. Modern administrative lines played no role in reconstructing political frontiers. The 173 archived settlement points remain unchanged. Sixteen fall outside the revised land polygons, including Piombino and Alghero. Check precise city locations independently.

## Structure and extension

| Path | Responsibility |
| --- | --- |
| index.html and css/style.css | Page structure, responsive sidebar and map controls |
| js/map.js | Load the selected year, render GeoJSON, handle selection and legend |
| js/controls.js and js/search.js | Zoom, label visibility, opacity and search |
| data/1454/territories.geojson | MultiPolygon features with name, color and accuracy |
| data/1454/cities.geojson | Point features with name and boolean major |
| data/sources.json | Sources and limitations by year, with paths relative to the repository root |
| archive/ | Standalone prototypes preserved for comparison |

Coordinates use WGS84 longitude followed by latitude. Leaflet reads GeoJSON directly. Each territory retains its islands and rings as one feature. To add another snapshot, create both collections under data/YYYY/, register its sources, and update the year in js/map.js and the page title and historical context in index.html. Only 1454 is selectable in this release.

## Verification

Use Python 3.10 or newer. The first check needs only the standard library. The second needs Python Playwright, Chromium at /usr/bin/chromium and the local server above.

```sh
python3 tests/check_data.py
python3 tests/smoke.py http://127.0.0.1:3001/
```

The data check preserves v0.4.0 settlement coordinates, names, major flags and territory colours. It checks ring closure and unique ownership at historical control points. For boundary edits also run `python3 tests/check_borders.py` with Shapely 2.1+ and GEOS 3.12+ to detect self-intersections, overlap, winding errors, narrow gaps and unmatched shared edges. The browser check exercises desktop and mobile layouts with external tiles blocked. Check live tile rendering and attribution separately when online.

## Publishing and credits

In GitHub Pages settings choose **Deploy from a branch**, then **main** and **/(root)** after merging. No compilation is needed. Keep relative asset paths so the site works under /CarteItalia/. Verify both GeoJSON requests and a city search on the deployed site.

- Keep the visible [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) attribution. OpenStreetMap data is licensed under ODbL. Follow the [standard tile policy](https://operations.osmfoundation.org/policies/tiles/), including caching and the ban on bulk downloads.
- Leaflet 1.9.4 comes from the official leaflet npm package. Retain its [BSD 2-Clause notice](vendor/leaflet/LICENSE).
- Authorship and reuse rights for the supplied reference images have not been established. Verify credits and redistribution permissions before publishing the repository contents through Pages, which can also expose the reference files.
