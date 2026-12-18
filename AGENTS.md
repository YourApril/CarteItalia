# Carte Italia development

Build a reading companion for Renaissance Italian history. Preserve the v1.3.13 static GitHub Pages workflow and the 1454 view after the Peace of Lodi.

- Work in the existing isolated checkout. Create a worktree only on explicit request.
- Keep original prototypes and reference images out of the repository. Cite sources in text. Modern geography is supplementary. Never infer historical frontiers from modern administrative divisions.
- Prefer English Wikipedia for historical citations. Then look for English encyclopaedias or openly available history books. Cite books under copyright by reference only and keep other-language sources when they supply a fact the English sources do not cover.
- Keep historical features in data/YYYY/ as WGS84 GeoJSON in longitude, latitude order. Preserve ring closure, holes and islands. Record sources, uncertainty and omissions in data/sources.json and MAINTAINERS.md. Explain intentional changes from v0.4.0 and review migration assertions before changing historical data.
- Keep assets relative, separate presentation from data, and avoid build steps, backend services and API keys. Retain Leaflet licensing and visible attribution for the active geographic sources. Repack GIS edits and run the freshness check in MAINTAINERS.md.
- Follow README.md to serve the root and MAINTAINERS.md to run the Python checks. For UI changes verify desktop and mobile controls, search, sidebar profiles, zoom-dependent labels, reset and the uncompressed data fallback. Report any untested external services.

# Version Housekeeping
- On release, update the asset query versions in index.html and js/map.js together. Run tests/smoke.py to verify that cached assets from older releases cannot be reused.
- Current version is _v1.3.13_
- Major changes will be dictated me and will update the first decimal point
- Moderate changes will be dictated by you and will update the second decimal point
- Minor changes will be dictate day you and will update the third decimal point.
