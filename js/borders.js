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

export function borderBuilder(atlas, renderer) {
  const { regions, supported } = atlas.objects;
  const owners = new Map();
  for (const geometry of regions.geometries) {
    for (const arc of geometry.arcs.flat(2)) {
      const id = index(arc);
      if (!owners.has(id)) owners.set(id, []);
      owners.get(id).push(geometry);
    }
  }
  const confident = new Set(supported.arcs.map(index));
  return (geometry) => {
    const group = L.layerGroup();
    const lines = [[], [], [], []];
    for (const arc of geometry.arcs.flat(2)) {
      const id = index(arc);
      const sides = owners.get(id);
      // Stagger the two colours on shared, uncertain fronts.
      if (sides.length === 1) lines[3].push([arc]);
      else if (confident.has(id)) lines[0].push([arc]);
      else lines[1 + sides.indexOf(geometry)].push([arc]);
    }
    lines.forEach((arcs, i) => {
      if (!arcs.length) return;
      const shoreline = i === 3;
      const dotted = i === 1 || i === 2;
      const feature = topojson.feature(atlas, {
        type: "MultiLineString",
        arcs,
      });
      L.geoJSON(feature, {
        pane: "edges",
        renderer,
        interactive: false,
        shoreline,
        smoothFactor: shoreline ? 1.5 : 0,
        className: shoreline ? "confident shoreline" : dotted ? "approximate" : "confident",
        color: geometry.properties.color,
        weight: dotted ? 1.8 : 1.5,
        dashArray: dotted ? "0.4 5.6" : null,
        dashOffset: i === 2 ? "3" : "0",
      }).addTo(group);
    });
    return group;
  };
}
