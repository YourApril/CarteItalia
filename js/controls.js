const $ = (id) => document.getElementById(id);
const narrow = matchMedia("(max-width: 900px)");

export function setupPanel(map, states, refresh, initiallyOpen = !narrow.matches, visible = null) {
  function panel(open) {
    const resized = $("panel").hidden === open;
    $("panel").hidden = !open;
    $("open").hidden = open;
    if (resized) map.invalidateSize({ animate: false });
  }
  $("close").onclick = () => panel(false);
  $("open").onclick = () => panel(true);
  narrow.onchange = () => panel(!narrow.matches);
  panel(initiallyOpen);
  const rows = [...states.values()].map((state) => {
    const { name, region, type, color } = state;
    const row = document.createElement("div");
    row.style.setProperty("--state", color);
    const button = document.createElement("button");
    button.title = name;
    button.setAttribute("aria-label", name);
    const title = document.createElement("span");
    const subtitle = document.createElement("small");
    subtitle.textContent = type;
    title.append(region, subtitle);
    button.append(document.createElement("i"), title);
    button.onclick = () => state.focus();
    const toggle = document.createElement("input");
    toggle.type = "checkbox";
    toggle.setAttribute("aria-label", "Show " + name);
    toggle.checked = visible === null || visible.has(region);
    toggle.onchange = refresh;
    state.toggle = toggle;
    row.append(button, toggle);
    return { row, region, type };
  });
  function sort() {
    const byType = $("sort").value === "type";
    rows.sort(
      (a, b) =>
        (byType && a.type.localeCompare(b.type, "en")) ||
        a.region.localeCompare(b.region, "en"),
    );
    $("legend").replaceChildren(...rows.map((x) => x.row));
    $("legend").scrollTop = 0;
  }
  $("sort").onchange = sort;
  sort();
  for (const [id, show] of [
    ["hide-states", false],
    ["show-states", true],
  ]) {
    $(id).onclick = () => {
      for (const state of states.values()) state.toggle.checked = show;
      refresh();
    };
  }
  return () => {
    if ($("panel").hidden) panel(true);
    $("panel").scrollTop = 0;
    $("results").replaceChildren();
    $("q").value = "";
  };
}

export function setupControls(map, bounds, states, refresh, clearSelection) {
  function sync() {
    $("zoom").value = map.getZoom();
    $("level").textContent = map.getZoom().toFixed(2);
    refresh();
  }
  $("zoom").oninput = (e) => map.setZoom(+e.target.value, { animate: false });
  $("plus").onclick = () => map.zoomIn();
  $("minus").onclick = () => map.zoomOut();
  $("reset").onclick = () => {
    clearSelection();
    map.fitBounds(bounds());
  };
  function syncZoomMinimum() {
    $("zoom").min = map.getMinZoom();
  }
  map.on("zoomlevelschange", syncZoomMinimum);
  map.on("zoomend", sync);
  syncZoomMinimum();
  for (const [id, other] of [
    ["all", "capitals"],
    ["capitals", "all"],
  ]) {
    $(id).onchange = () => {
      if ($(id).checked) $(other).checked = false;
      refresh();
    };
  }
  $("opacity").oninput = (e) => {
    for (const state of states.values())
      state.layer.setStyle({ fillOpacity: +e.target.value });
  };
  $("map").addEventListener("pointerdown", () => {
    $("settings").open = false;
  });
  sync();
}

// Place capital names first and keep them visible in crowded areas.
export function placeLabels(map, states, forceAll) {
  const visible = [];
  const occupied = [];
  const { x: width, y: height } = map.getSize();
  for (const state of states.values()) {
    for (const { marker, capital, major } of state.cities) {
      if (!map.hasLayer(marker)) continue;
      const label = marker.getTooltip().getElement();
      if (!label) continue;
      const { x, y } = map.latLngToContainerPoint(marker.getLatLng());
      if (forceAll) {
        label.style.translate = "";
        label.style.visibility = "visible";
        continue;
      }
      if (x < -12 || x > width + 12 || y < -12 || y > height + 12) {
        label.style.visibility = "hidden";
        continue;
      }
      const r = capital ? 7 : 4;
      occupied.push([x - r, y - r, x + r, y + r]);
      visible.push({
        x,
        y,
        label,
        w: label.offsetWidth,
        h: label.offsetHeight,
        capital,
        priority: 2 * Number(capital) + Number(major),
        offset: capital ? 12 : 5,
      });
    }
  }
  visible.sort((a, b) => b.priority - a.priority || b.w - a.w);
  for (const { label, x, y, w, h, offset, capital } of visible) {
    const candidates = [
      [offset, 0],
      [-w - offset, 0],
      [-w / 2, -offset - h / 2],
      [-w / 2, offset + h / 2],
      [offset, -h],
      [-offset - w, -h],
      [offset, h],
      [-offset - w, h],
    ];
    let placed = false;
    for (const [dx, dy] of candidates) {
      const left = x + dx,
        top = y + dy - h / 2,
        right = left + w,
        bottom = top + h;
      if (
        left < 0 ||
        right > width ||
        top < 0 ||
        bottom > height ||
        occupied.some(
          ([a, b, c, d]) =>
            left < c + 1 && right > a - 1 && top < d + 1 && bottom > b - 1,
        )
      )
        continue;
      label.style.translate =
        Math.round(dx - offset) + "px " + Math.round(dy) + "px";
      placed = true;
      occupied.push([left, top, right, bottom]);
      break;
    }
    if (!placed && capital) {
      label.style.translate = "";
      occupied.push([x + offset, y - h / 2, x + offset + w, y + h / 2]);
    }
    label.style.visibility = placed || capital ? "visible" : "hidden";
  }
}
