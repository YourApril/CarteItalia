# CarteItalia development

Build a reading companion for Renaissance Italian history. Preserve the v5 static GitHub Pages workflow and the 1454 view after the Peace of Lodi.

- Work in the existing isolated checkout. Create a worktree only on explicit request.
- Keep archive/ and references/ intact. Use the Peace of Lodi JPG as the primary historical reference. Modern geography is supplementary. Never infer historical frontiers from modern administrative divisions.
- Keep historical features in data/YYYY/ as WGS84 GeoJSON in longitude, latitude order. Preserve ring closure, holes and islands. Record sources, uncertainty and omissions in data/sources.json and README.md. Explain intentional changes from v4 and review migration assertions before changing historical data.
- Keep assets relative, separate presentation from data, and avoid build steps, backend services and API keys. Retain Leaflet licensing and visible OpenStreetMap attribution.
- Follow README.md to serve the root and run both Python checks. For UI changes verify desktop and mobile controls, search, popups, zoom-dependent labels, reset and the missing-tile fallback. Report any untested external services.
