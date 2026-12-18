import { VectorTile, Pbf } from "../vendor/vector/decoder.js?v=1.3.13";

const palettes = {
  "osm-terrain": {
    land: "#30352c",
    water: "#17272d",
    green: "#3d513d",
    fields: "#494933",
  },
  dark: {
    land: "#282828",
    water: "#111",
    green: "#24342c",
    urban: "#333",
    road: "#626262",
    building: "#484848",
  },
  light: {
    land: "#eeeae1",
    water: "#b6cdd3",
    green: "#d1dfca",
    urban: "#e4dbcf",
    road: "#fff",
    building: "#cbbeaf",
  },
};

const naturalLayers = ["landuse", "landcover", "water", "waterway"];
const streetLayers = [...naturalLayers, "building", "transportation"];
const terrainLandUses = new Set([
  "allotments", "farmland", "forest", "grass", "meadow", "orchard", "vineyard",
]);

// Only draw geographic features. Ignore names, symbols and modern political lines.
function draw(canvas, bytes, style) {
  const colors = palettes[style];
  const terrain = style === "osm-terrain";
  const { layers } = new VectorTile(new Pbf(new Uint8Array(bytes)));
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = colors.land;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (const name of terrain ? naturalLayers : streetLayers) {
    const layer = layers[name];
    if (!layer) continue;
    for (let i = 0; i < layer.length; i++) {
      const feature = layer.feature(i);
      if (feature.type !== 2 && feature.type !== 3) continue;
      const kind = feature.properties.class;
      if (kind === "ferry") continue;
      if (terrain && name === "landuse" && !terrainLandUses.has(kind)) continue;
      const color =
        name === "transportation"
          ? colors.road
          : name.startsWith("water")
            ? colors.water
            : name === "building"
              ? colors.building
              : name === "landuse"
                ? terrain ? colors.fields : colors.urban
                : colors.green;
      const scale = canvas.width / feature.extent;
      ctx.beginPath();
      for (const line of feature.loadGeometry()) {
        line.forEach(({ x, y }, j) =>
          j
            ? ctx.lineTo(x * scale, y * scale)
            : ctx.moveTo(x * scale, y * scale),
        );
      }
      if (feature.type === 3) {
        ctx.fillStyle = color;
        ctx.fill("evenodd");
      } else {
        ctx.strokeStyle = color;
        ctx.lineWidth = ["motorway", "trunk", "primary", "river"].includes(kind)
          ? 3
          : 1.5;
        ctx.stroke();
      }
    }
  }
}

export function streets(style, bounds) {
  // OpenFreeMap rotates the tile path when new planet data is released.
  const template = fetch("https://tiles.openfreemap.org/planet").then(
    async (response) => {
      if (!response.ok) throw Error("Tile index unavailable");
      return (await response.json()).tiles[0];
    },
  );
  const layer = L.gridLayer({
    pane: "streets",
    bounds,
    maxNativeZoom: 14,
    keepBuffer: 4,
    updateWhenIdle: false,
    updateInterval: 100,
    noWrap: true,
    attribution:
      '<a href="https://openfreemap.org">OpenFreeMap</a> · <a href="https://openmaptiles.org/">© OpenMapTiles</a> · <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>',
  });
  const requests = new Map();
  let worker;
  if (window.OffscreenCanvas && window.Worker) {
    try {
      worker = new Worker(import.meta.url, { type: "module" });
    } catch {
      // Some browser policies allow scripts but block worker creation.
      // Use the same local drawing path as browsers without OffscreenCanvas.
    }
  }
  if (worker) {
    worker.onmessage = ({ data: { id, bitmap } }) => {
      const job = requests.get(id);
      if (job && bitmap) {
        job.tile.getContext("2d").drawImage(bitmap, 0, 0);
        job.done(null, job.tile);
        requests.delete(id);
      } else if (job) job.done(new Error("Invalid tile"), job.tile);
      bitmap?.close();
    };
    worker.onerror = () => layer.fire("tileerror");
  }
  let nextId = 0;
  layer.on("tileunload", ({ tile }) => {
    requests.get(tile.jobId)?.controller.abort();
    requests.delete(tile.jobId);
  });
  layer.on("remove", () => {
    worker?.terminate();
    for (const job of requests.values()) job.controller.abort();
    requests.clear();
  });
  layer.createTile = (coords, done) => {
    const tile = document.createElement("canvas");
    tile.width = tile.height = 512;
    const id = (tile.jobId = ++nextId);
    const controller = new AbortController();
    requests.set(id, { tile, done, controller });
    template
      .then(async (url) => {
        if (!requests.has(id)) return;
        const response = await fetch(L.Util.template(url, coords), {
          signal: controller.signal,
        });
        if (!response.ok) throw Error("Street tile unavailable");
        const bytes = await response.arrayBuffer();
        if (!requests.has(id)) return;
        if (worker) worker.postMessage({ id, bytes, style }, [bytes]);
        else {
          draw(tile, bytes, style);
          requests.delete(id);
          done(null, tile);
        }
      })
      .catch((error) => {
        if (requests.delete(id)) done(error, tile);
      });
    return tile;
  };
  return layer;
}

// Decode and paint away from the UI thread when the browser supports it.
if (typeof window === "undefined") {
  const canvas = new OffscreenCanvas(512, 512);
  self.onmessage = ({ data: { id, bytes, style } }) => {
    draw(canvas, bytes, style);
    const bitmap = canvas.transferToImageBitmap();
    self.postMessage({ id, bitmap }, [bitmap]);
  };
}
