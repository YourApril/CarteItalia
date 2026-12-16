# CarteItalia 5.0

Explore the political geography of Italy after the Peace of Lodi in 1454 while reading Renaissance history. The atlas overlays 25 historical territories and 173 settlements on a modern OpenStreetMap basemap.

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

The [supplied Peace of Lodi plate](references/Italy_1454_after_the_Peace_of_Lodi.jpg) is the primary historical reference. Its insets show details that the simplified overlay cannot resolve. V5 preserves the [v4 transcription](archive/Italy_1454_v4.html), including the earlier approximate georeferencing. No new borders were traced. The location and province maps in [the source register](data/sources.json) provide geographic context only.

All boundaries are approximate and individually unverified. Treat the outlines of small lordships such as Carpi and Mirandola as schematic. Labels for Papal fiefs and suzerainty simplify overlapping authority. Corsica is omitted. City positions and prominence follow v4. Modern roads, labels and borders on the basemap describe present geography. Use the plate and scholarly sources to check specific historical claims.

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

The migration check compares every v4 coordinate, name, colour and major flag and verifies ring closure. The browser check exercises desktop and mobile layouts with external tiles blocked. Check live tile rendering and attribution separately when online.

## Publishing and credits

In GitHub Pages settings choose **Deploy from a branch**, then **main** and **/(root)** after merging. No compilation is needed. Keep relative asset paths so the site works under /CarteItalia/. Verify both GeoJSON requests and a city search on the deployed site.

- Keep the visible [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) attribution. OpenStreetMap data is licensed under ODbL. Follow the [standard tile policy](https://operations.osmfoundation.org/policies/tiles/), including caching and the ban on bulk downloads.
- Leaflet 1.9.4 comes from the official leaflet npm package. Retain its [BSD 2-Clause notice](vendor/leaflet/LICENSE).
- Authorship and reuse rights for the supplied reference images have not been established. Verify credits and redistribution permissions before publishing the repository contents through Pages, which can also expose the reference files.
