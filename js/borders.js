// TopoJSON represents a reversed arc by the bitwise complement of its index.
const index = (arc) => (arc < 0 ? ~arc : arc);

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
    const lines = [[], [], []];
    for (const arc of geometry.arcs.flat(2)) {
      const id = index(arc);
      const sides = owners.get(id);
      // Stagger the two colours on shared, uncertain fronts.
      const solid = sides.length === 1 || confident.has(id);
      lines[solid ? 0 : 1 + sides.indexOf(geometry)].push([arc]);
    }
    lines.forEach((arcs, i) => {
      if (!arcs.length) return;
      const feature = topojson.feature(atlas, {
        type: "MultiLineString",
        arcs,
      });
      L.geoJSON(feature, {
        pane: "edges",
        renderer,
        interactive: false,
        smoothFactor: 0,
        className: i ? "approximate" : "confident",
        color: geometry.properties.color,
        weight: i ? 1.8 : 1.5,
        dashArray: i ? "0.4 5.6" : null,
        dashOffset: i === 2 ? "3" : "0",
      }).addTo(group);
    });
    return group;
  };
}
