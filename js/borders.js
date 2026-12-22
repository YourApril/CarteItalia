// TopoJSON represents a reversed arc by the bitwise complement of its index.
const index = (arc) => (arc < 0 ? ~arc : arc);

// Leaflet simplifies in screen pixels after clipping. Round the remaining
// shoreline bends locally, keeping endpoints fixed at political junctions.
// Only the decorative stroke changes. Hit areas keep their GIS geometry.
export function coastlinePath(parts) {
  const path = [];
  for (const points of parts) {
    const last = points.length - 1;
    if (last < 1 || (last === 1 && points[0].equals(points[1]))) continue;
    path.push("M", points[0].x, points[0].y);
    for (let i = 1; i < last; i++) {
      const point = points[i];
      const before = points[i - 1];
      const after = points[i + 1];
      const enter = Math.min(0.5, 6 / point.distanceTo(before));
      const exit = Math.min(0.5, 6 / point.distanceTo(after));
      path.push(
        "L", Math.round(point.x + (before.x - point.x) * enter),
        Math.round(point.y + (before.y - point.y) * enter),
        "Q", point.x, point.y,
        Math.round(point.x + (after.x - point.x) * exit),
        Math.round(point.y + (after.y - point.y) * exit),
      );
    }
    path.push("L", points[last].x, points[last].y);
  }
  return path.join(" ") || "M0 0";
}

// Count context land too, so borders against uncoloured territory stay inland.
function shorelineArcs(atlas) {
  const uses = new Map();
  for (const geometry of atlas.objects.regions.geometries) {
    for (const arc of geometry.arcs.flat(2)) {
      const id = index(arc);
      uses.set(id, (uses.get(id) || 0) + 1);
    }
  }
  return new Set([...uses].filter(([, count]) => count === 1).map(([id]) => id));
}

function drawBorder(feature, casingRenderer, coreRenderer, shoreline = false) {
  const group = L.layerGroup();
  for (const [pane, renderer, color, weight] of [
    ["edge-casing", casingRenderer, "#000000", 3],
    ["edges", coreRenderer, "#ffffff", 1],
  ]) {
    L.geoJSON(feature, {
      pane, renderer, color, weight,
      interactive: false,
      shoreline,
      smoothFactor: shoreline ? 2.5 : 0,
      className: shoreline ? "shoreline" : "state-border",
    }).addTo(group);
  }
  return group;
}

export function coastBorder(atlas, casingRenderer, coreRenderer) {
  // Interior rings keep lakes in the basemap without drawing a border around them.
  const arcs = atlas.objects.land.arcs.map(([ring]) => ring);
  const outline = topojson.feature(atlas, { type: "MultiLineString", arcs });
  return drawBorder(outline, casingRenderer, coreRenderer, true);
}

export function borderBuilder(atlas, casingRenderer, coreRenderer) {
  const shores = shorelineArcs(atlas);
  return (geometry) => {
    const arcs = geometry.arcs.flat(2).filter(arc => !shores.has(index(arc))).map(arc => [arc]);
    const feature = topojson.feature(atlas, { type: "MultiLineString", arcs });
    return drawBorder(feature, casingRenderer, coreRenderer);
  };
}
