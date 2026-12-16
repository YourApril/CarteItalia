import { setupControls } from "./controls.js";
import { setupSearch } from "./search.js";

const year = 1454;
const bounds = [
  [35.4, 4.7],
  [47.5, 19],
];
const status = document.getElementById("status");

async function load(dataset) {
  const response = await fetch(`./data/${year}/${dataset}.geojson`);
  if (!response.ok) throw Error(`${dataset}: ${response.status}`);
  return response.json();
}

function render([territories, cities]) {
  const map = L.map("map", {
    minZoom: 4,
    maxZoom: 16,
    zoomSnap: 0.25,
    zoomAnimation: false,
    zoomControl: false,
  }).fitBounds(bounds);
  const tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
  });
  tiles.on("tileerror", () => {
    status.textContent = "Some modern map tiles are unavailable.";
    status.hidden = false;
  });
  tiles.on("loading", () => {
    status.hidden = true;
  });
  tiles.addTo(map);
  const entries = [],
    layers = [],
    marks = [];
  let selected;
  function choose(name, layer) {
    selected?.setStyle({ weight: 1.3 });
    selected = layer;
    layer?.setStyle({ weight: 3 });
    document.getElementById("info").textContent = name;
  }
  L.geoJSON(territories, {
    style: (feature) => ({
      // Keep shared frontiers identical at every zoom level.
      smoothFactor: 0,
      color: "#55483e",
      weight: 1.3,
      fillColor: feature.properties.color,
      fillOpacity: 0.45,
    }),
    onEachFeature({ properties: { name, color, note } }, layer) {
      const popup = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = name;
      popup.append(title);
      if (note) popup.append(document.createElement("br"), note);
      layer.bindTooltip(name, { sticky: true }).bindPopup(popup);
      layer.on("click", () => choose(name, layer));
      layers.push(layer);
      function focus() {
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
      document.getElementById("legend").append(button);
    },
  }).addTo(map);
  L.geoJSON(cities, {
    pointToLayer({ properties: { name, major } }, position) {
      const marker = L.circleMarker(position, {
        radius: major ? 4 : 2.5,
        color: "#fff",
        weight: 1,
        fillColor: "#28251e",
        fillOpacity: 1,
      });
      marker.bindPopup(name + " · historical settlement");
      const select = () => choose(name + " · city");
      marker.on("click", select);
      marks.push([name, marker, major]);
      entries.push([
        name,
        () => {
          map.setView(position, 10);
          marker.openPopup();
          select();
        },
      ]);
      return marker;
    },
  }).addTo(map);
  setupControls(map, bounds, layers, marks);
  setupSearch(entries);
}
Promise.all([load("territories"), load("cities")])
  .then(render)
  .catch((error) => {
    status.hidden = false;
    status.textContent =
      "Could not load the atlas. Check the data files and serve over HTTP.";
    console.error(error);
  });
