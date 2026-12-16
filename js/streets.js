import { VectorTile, Pbf } from "../vendor/vector/decoder.js?v=1.0.0";

const palettes = {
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

// Only draw geographic features. Ignore names, symbols and modern political lines.
function draw(canvas, bytes, colors) {
  const { layers } = new VectorTile(new Pbf(new Uint8Array(bytes)));
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = colors.land;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (const name of [
    "landuse",
    "landcover",
    "water",
    "waterway",
    "building",
    "transportation",
  ]) {
    const layer = layers[name];
    if (!layer) continue;
    for (let i = 0; i < layer.length; i++) {
      const feature = layer.feature(i);
      if (feature.type !== 2 && feature.type !== 3) continue;
      const kind = feature.properties.class;
      if (kind === "ferry") continue;
      const color =
        name === "transportation"
          ? colors.road
          : name.startsWith("water")
            ? colors.water
            : name === "building"
              ? colors.building
              : name === "landuse"
                ? colors.urban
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

export function streets(style) {
  // OpenFreeMap rotates the tile path when new planet data is released.
  const template = fetch("https://tiles.openfreemap.org/planet").then(
    async (response) => {
      if (!response.ok) throw Error("Tile index unavailable");
      return (await response.json()).tiles[0];
    },
  );
  const layer = L.gridLayer({
    pane: "streets",
    maxNativeZoom: 14,
    noWrap: true,
    attribution:
      '<a href="https://openfreemap.org">OpenFreeMap</a> · <a href="https://openmaptiles.org/">© OpenMapTiles</a> · <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>',
  });
  layer.createTile = (coords, done) => {
    const tile = document.createElement("canvas");
    tile.width = tile.height = 512;
    template
      .then(async (url) => {
        if (!tile.isConnected) return;
        const response = await fetch(L.Util.template(url, coords));
        if (!response.ok) throw Error("Street tile unavailable");
        draw(tile, await response.arrayBuffer(), palettes[style]);
        done(null, tile);
      })
      .catch((error) => done(error, tile));
    return tile;
  };
  return layer;
}
