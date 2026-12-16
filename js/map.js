import { setupControls } from "./controls.js";
import { setupSearch } from "./search.js";

const year = 1454;
const bounds = [
  [35.4, 4.7],
  [47.5, 19],
];
const status = document.getElementById("status");

async function load(file) {
  const response = await fetch(`./data/${year}/${file}`);
  if (!response.ok) throw Error(`${file}: ${response.status}`);
  return response;
}

async function loadMap() {
  if (window.DecompressionStream) {
    try {
      const response = await load("map.gz");
      // A static host can also send this file with Content-Encoding: gzip.
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (bytes[0] !== 0x1f) return JSON.parse(new TextDecoder().decode(bytes));
      const stream = new Blob([bytes])
        .stream()
        .pipeThrough(new DecompressionStream("gzip"));
      return await new Response(stream).json();
    } catch (error) {
      console.warn("Loading uncompressed atlas instead", error);
    }
  }
  return Promise.all(
    ["atlas.topojson", "cities.geojson"].map(async (file) =>
      (await load(file)).json(),
    ),
  );
}

function render([atlas, cities]) {
  const map = L.map("map", {
    minZoom: 4,
    maxZoom: 16,
    zoomSnap: 0.25,
    zoomAnimation: false,
    zoomControl: false,
  }).fitBounds(bounds);
  const { land, regions } = atlas.objects;
  const baseStyle = { interactive: false, smoothFactor: 0, color: "#355365" };
  L.geoJSON(topojson.feature(atlas, land), {
    ...baseStyle,
    className: "coast",
    weight: 1.6,
    fillColor: "#f6f0dc",
    fillOpacity: 1,
    attribution:
      '<a href="https://www.soest.hawaii.edu/pwessel/gshhg/">GSHHG</a> · <a href="https://www.geonames.org/">GeoNames</a>',
  }).addTo(map);
  // Keep toggled regions below the city markers, even when added back later.
  map.createPane("territories").style.zIndex = 410;
  map.createPane("places").style.zIndex = 420;
  const borders = L.geoJSON(null, {
    ...baseStyle,
    pane: "territories",
    className: "frontier",
    weight: 1.8,
    color: "#413627",
    dashArray: "0.5 3.5",
    lineCap: "round",
  }).addTo(map);
  const entries = [],
    layers = [],
    marks = [];
  const states = new Map();
  let selected;
  function choose(name, layer) {
    if (selected instanceof L.Polygon)
      selected.getElement()?.classList.remove("selected");
    selected = layer;
    if (layer instanceof L.Polygon)
      layer.getElement()?.classList.add("selected");
    document.getElementById("info").textContent = name;
  }
  function refreshBorders() {
    const visible = (g) => states.get(g.properties?.name)?.checkbox.checked;
    borders.clearLayers();
    // Exposed edges are already drawn by the solid land layer.
    const lines = topojson.mesh(
      atlas,
      regions,
      (a, b) => a !== b && (visible(a) || visible(b)),
    );
    if (lines.coordinates.length) borders.addData(lines).bringToFront();
  }
  function setVisible(state, show) {
    state.checkbox.checked = show;
    if (!show && selected && state.group.hasLayer(selected))
      choose("Click a state or settlement.");
    if (show) state.group.addTo(map);
    else state.group.remove();
  }
  function reveal(state) {
    if (state.checkbox.checked) return;
    setVisible(state, true);
    refreshBorders();
  }
  const legend = document.createDocumentFragment();
  for (const geometry of regions.geometries) {
    if (!geometry.properties?.name) continue; // uncoloured neighbouring land
    const { name, color, note } = geometry.properties;
    const layer = L.GeoJSON.geometryToLayer(topojson.feature(atlas, geometry), {
      pane: "territories",
      smoothFactor: 0,
      stroke: false,
      fillColor: color,
      fillOpacity: 0.62,
    });
    const group = L.layerGroup([layer]).addTo(map);
    const popup = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = name;
    popup.append(title);
    if (note) popup.append(document.createElement("br"), note);
    layer.bindTooltip(name, { sticky: true }).bindPopup(popup);
    layer.on("click", () => choose(name, layer));
    layers.push(layer);

    const row = document.createElement("div");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = true;
    checkbox.setAttribute("aria-label", "Show " + name);
    const state = { checkbox, group, layer };
    states.set(name, state);
    checkbox.onchange = () => {
      setVisible(state, checkbox.checked);
      refreshBorders();
    };
    function focus() {
      reveal(state);
      choose(name, layer);
      map.fitBounds(layer.getBounds(), { maxZoom: 10 });
      layer.openPopup();
    }
    entries.push([name, focus]);
    const button = document.createElement("button");
    const swatch = document.createElement("i");
    swatch.style.background = color;
    button.append(swatch, name);
    button.onclick = focus;
    row.append(checkbox, button);
    legend.append(row);
  }
  document.getElementById("legend").append(legend);
  refreshBorders();
  for (const [id, show] of [
    ["show-states", true],
    ["hide-states", false],
  ]) {
    document.getElementById(id).onclick = () => {
      for (const state of states.values()) setVisible(state, show);
      refreshBorders();
    };
  }
  for (const {
    properties: { name, major, state },
    geometry,
  } of cities.features) {
    const position = L.GeoJSON.coordsToLatLng(geometry.coordinates);
    const owner = states.get(state);
    const marker = L.circleMarker(position, {
      pane: "places",
      radius: major ? 4 : 2.5,
      color: "#fff",
      weight: 1,
      fillColor: "#28251e",
      fillOpacity: 1,
    }).addTo(owner.group);
    marker.bindPopup(name + " · historical settlement");
    const select = () => choose(name + " · city", marker);
    marker.on("click", select);
    marks.push([name, marker, major]);
    entries.push([
      name,
      () => {
        reveal(owner);
        map.setView(position, 10);
        marker.openPopup();
        select();
      },
    ]);
  }
  setupControls(map, bounds, layers, marks);
  setupSearch(entries);
}
loadMap()
  .then(render)
  .catch((error) => {
    status.hidden = false;
    status.textContent =
      "Could not load the atlas. Check the data files and serve over HTTP.";
    console.error(error);
  });
