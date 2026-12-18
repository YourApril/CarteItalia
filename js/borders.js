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

// Generalize arcs in the lagoon and delta in geographic space so fine
// shoreline zigzags do not reappear at close zoom. All display layers use
// these same arcs. Keep inland edges, junctions and small islands intact.
export function generalizeVenetianCoast(atlas) {
  const { scale, translate } = atlas.transform;
  for (const id of shorelineArcs(atlas)) {
    const arc = atlas.arcs[id];
    let x = 0, y = 0;
    const points = arc.map(([dx, dy]) => {
      x += dx;
      y += dy;
      return L.point(x, y);
    });
    const isLocal = (point) => {
      const lon = point.x * scale[0] + translate[0];
      const lat = point.y * scale[1] + translate[1];
      return lon >= 12 && lon <= 13.2 && lat >= 44.7 && lat <= 45.75;
    };
    if (points.length < 5) continue;

    // The two quantization axes have similar ground distances at 45° N.
    // 220 metres corresponds to roughly 265 grid units in this dataset.
    const simplified = [];
    for (let start = 0; start < points.length;) {
      let end = start + 1;
      if (isLocal(points[start])) {
        while (end < points.length && isLocal(points[end])) end++;
      }
      simplified.push(...L.LineUtil.simplify(points.slice(start, end), 0.002 / scale[1]));
      start = end;
    }
    if (simplified.length === points.length) continue;
    if (points[0].equals(points.at(-1)) && simplified.length < 4) continue;
    let previous = L.point(0, 0);
    atlas.arcs[id] = simplified.map((point) => {
      const delta = [point.x - previous.x, point.y - previous.y];
      previous = point;
      return delta;
    });
  }
}

export function borderBuilder(atlas, casingRenderer, coreRenderer) {
  // Separate panes keep every white core above every black casing at junctions.
  const strokes = [
    { pane: "edge-casing", renderer: casingRenderer, color: "#000000", weight: 3 },
    { pane: "edges", renderer: coreRenderer, color: "#ffffff", weight: 1 },
  ];
  const shores = shorelineArcs(atlas);
  return (geometry) => {
    const group = L.layerGroup();
    const inland = [];
    const coast = [];
    for (const arc of geometry.arcs.flat(2)) {
      (shores.has(index(arc)) ? coast : inland).push([arc]);
    }
    for (const [arcs, shoreline] of [[inland, false], [coast, true]]) {
      if (!arcs.length) continue;
      const feature = topojson.feature(atlas, { type: "MultiLineString", arcs });
      for (const stroke of strokes) {
        L.geoJSON(feature, {
          ...stroke,
          interactive: false,
          shoreline,
          smoothFactor: shoreline ? 2.5 : 0,
          className: shoreline ? "state-border shoreline" : "state-border",
        }).addTo(group);
      }
    }
    return group;
  };
}
