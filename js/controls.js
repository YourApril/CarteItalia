export function setupControls(map, bounds, layers, marks) {
  const $ = (id) => document.getElementById(id);
  function labels() {
    for (const [name, marker, major] of marks) {
      const show = $("all").checked || major || map.getZoom() >= 8;
      if (show && !marker.getTooltip())
        marker.bindTooltip(name, {
          permanent: true,
          direction: "right",
          className: "citylabel",
          offset: [4, 0],
        });
      if (!show && marker.getTooltip()) marker.unbindTooltip();
    }
  }
  const control = L.control({ position: "topright" });
  control.onAdd = () => {
    const d = L.DomUtil.create("div", "zoompanel");
    d.innerHTML =
      '<button id="minus" aria-label="Zoom out">−</button><input id="zoom" aria-label="Zoom level" type="range" min="4" max="16" step=".25"><button id="plus" aria-label="Zoom in">+</button><span id="level"></span><button id="reset">Reset</button>';
    L.DomEvent.disableClickPropagation(d);
    L.DomEvent.disableScrollPropagation(d);
    return d;
  };
  control.addTo(map);
  function sync() {
    $("zoom").value = map.getZoom();
    $("level").textContent = map.getZoom().toFixed(2);
    labels();
  }
  $("zoom").oninput = (e) => map.setZoom(+e.target.value, { animate: false });
  $("plus").onclick = () => map.zoomIn();
  $("minus").onclick = () => map.zoomOut();
  $("reset").onclick = () => map.closePopup().fitBounds(bounds);
  map.on("zoomend", sync);
  $("all").onchange = labels;
  $("opacity").oninput = (e) =>
    layers.forEach((p) => p.setStyle({ fillOpacity: +e.target.value }));
  sync();
}
