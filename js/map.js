import { setupControls, setupPanel, placeLabels } from "./controls.js?v=1.7.0";
import { setupSearch } from "./search.js?v=1.7.0";
import { borderBuilder, coastlinePath, generalizeVenetianCoast } from "./borders.js?v=1.7.0";

const parameters = new URLSearchParams(location.search);
const initialView = Number(parameters.get("year"));
const year = initialView === 1529 ? 1529 : 1454;
const yearTitle = year === 1529 ? "Peace of Cambrai" : "Peace of Lodi";
const releaseQuery = new URL(import.meta.url).search;
const status = document.getElementById("status");

async function load(file) {
  const response = await fetch(`./data/${year}/${file}${releaseQuery}`);
  if (!response.ok) throw Error(`${file}: ${response.status}`);
  return response;
}

async function loadMap() {
  if (window.DecompressionStream) {
    try {
      const response = await load("map.gz");
      // A static host can also send this file with Content-Encoding: gzip.
      if (response.headers.get("content-encoding") === "gzip")
        return await response.json();
      const stream = response.body.pipeThrough(new DecompressionStream("gzip"));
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

const $ = (id) => document.getElementById(id);

function profileContent(state, city, article) {
  const { name, seat, profile, note } = state;
  const content = document.createDocumentFragment();
  function row(tag, text, className) {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = text;
    content.append(element);
    return element;
  }
  function link(text, href) {
    const anchor = row("a", text, "profile-link");
    anchor.href = href;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
  }

  row("strong", city ? city + " · " + name : name, "profile-title");
  row("div", profile.office + (year === 1454 ? " · 9 April 1454" : " · 1529 settlement"), "profile-office");
  row("strong", profile.ruler, "profile-ruler");
  row("div", "Governing seat · " + seat, "profile-seat");
  row("div", profile.summary, "profile-summary");
  if (note) row("div", note, "profile-note");
  const sourceLabel = profile.sourceLanguage
    ? `Historical source (${profile.sourceLanguage})`
    : "Historical source";
  link(sourceLabel, profile.source);
  if (article)
    link(
      "City on Wikipedia",
      "https://en.wikipedia.org/wiki/" + encodeURIComponent(article),
    );
  return content;
}

// Leaflet normally clips every path again on each moveend. Reuse an oversized
// drawing until the viewport approaches its edge, including during long drags.
const BufferedSVG = L.SVG.extend({
  options: { padding: 0.45 },
  _updatePoly(layer, closed) {
    if (layer.options.shoreline) {
      this._setPath(layer, coastlinePath(layer._parts));
      return;
    }
    L.SVG.prototype._updatePoly.call(this, layer, closed);
  },
  getEvents() {
    const events = L.SVG.prototype.getEvents.call(this);
    const redraw = events.moveend;
    events.move = events.moveend = function () {
      const origin = this._map.containerPointToLayerPoint([0, 0]);
      const size = this._map.getSize();
      const margin = size.multiplyBy(0.1);
      if (
        !this._bounds ||
        this._zoom !== this._map.getZoom() ||
        !this._bounds.contains(origin.subtract(margin)) ||
        !this._bounds.contains(origin.add(size).add(margin))
      ) {
        redraw.call(this);
      }
    };
    return events;
  },
});
function renderer(pane) {
  return new BufferedSVG({ pane });
}

function basemap(map, atlas, coverage) {
  map.attributionControl.setPrefix(false);
  L.geoJSON(topojson.feature(atlas, atlas.objects.land), {
    interactive: false,
    smoothFactor: 1.4,
    className: "coast",
    renderer: renderer("overlayPane"),
    stroke: false,
    fillColor: "#292929",
    fillOpacity: 1,
    attribution:
      '<a href="https://www.soest.hawaii.edu/pwessel/gshhg/">GSHHG</a> · <a href="https://www.geonames.org/">GeoNames</a>',
  }).addTo(map);
  for (const [name, z] of [
    ["relief", 405],
    ["streets", 406],
    ["satellite", 406],
    ["territories", 410],
    ["edge-casing", 414],
    ["edges", 415],
    ["places", 420],
  ]) {
    map.createPane(name).style.zIndex = z;
  }
  const relief = L.imageOverlay(
    `./data/relief.webp${releaseQuery}`,
    [
      [29.53522956, -2.8125],
      [50.73645514, 28.125],
    ],
    {
      pane: "relief",
      opacity: 0.86,
      attribution: '<a href="./data/terrain.txt">Terrain credits</a>',
    },
  );
  const satellite = L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    {
      pane: "satellite",
      bounds: coverage,
      noWrap: true,
      attribution: 'Imagery © <a href="https://www.esri.com/en-us/arcgis/products/arcgis-living-atlas/imagery">Esri</a>, Vantor, Earthstar Geographics, and the GIS User Community',
    },
  );
  const selector = $("basemap");
  const message = $("base-message");
  let active;
  async function switchBase(value, warning = "") {
    active?.remove();
    active = null;
    selector.value = value;
    message.hidden = !warning;
    message.textContent = warning;
    document.body.classList.toggle("light-base", value === "light");
    if (value === "plain") return;
    if (value === "terrain") {
      active = relief.addTo(map);
      return;
    }

    if (value === "satellite") {
      active = satellite.addTo(map);
      return;
    }

    let streets;
    try {
      ({ streets } = await import("./streets.js?v=1.7.0"));
    } catch {
      if (selector.value === value)
        switchBase("terrain", "OpenStreetMap unavailable.");
      return;
    }
    if (selector.value !== value || active) return;
    const tiles = streets(value, coverage);
    tiles.on("tileerror", () => {
      if (active === tiles)
        switchBase("terrain", "OpenStreetMap tiles unavailable. Showing shaded relief.");
    });
    active = tiles.addTo(map);
  }
  satellite.on("tileerror", () => {
    if (active === satellite)
      switchBase("terrain", "Satellite imagery unavailable. Showing shaded relief.");
  });
  relief.on("error", () => {
    if (active === relief)
      switchBase("plain", "Terrain unavailable. Showing coastlines.");
  });
  selector.onchange = () => switchBase(selector.value);
  switchBase("terrain");
}

function render([atlas, cities]) {
  document.title = document.title.replace(" · 1454 · ", ` · ${year} · `);
  $("map-caption").textContent = `${yearTitle} · ${year}`;
  const coverage = L.latLngBounds([18, -32], [72, 62]);
  const minimumZoom = 4;
  const zoomStep = 0.25;
  const map = L.map("map", {
    minZoom: minimumZoom,
    maxBounds: coverage,
    maxBoundsViscosity: 1,
    maxZoom: 16,
    zoomSnap: zoomStep,
    zoomAnimation: false,
    fadeAnimation: false,
    zoomControl: false,
  });
  const regionalSize = map.project(coverage.getSouthEast(), 0)
    .subtract(map.project(coverage.getNorthWest(), 0));
  function fitViewportInsideRegion() {
    const size = map.getSize();
    const scale = Math.max(size.x / regionalSize.x, size.y / regionalSize.y);
    const requiredZoom = Math.ceil(map.getScaleZoom(scale, 0) / zoomStep) * zoomStep;
    map.setMinZoom(Math.max(minimumZoom, requiredZoom));
  }
  map.on("resize", () => {
    fitViewportInsideRegion();
    map.panInsideBounds(coverage, { animate: false });
  });

  const states = new Map(),
    entries = [];
  let placement;
  function arrange() {
    cancelAnimationFrame(placement);
    placement = requestAnimationFrame(() =>
      placeLabels(map, states, !seatsOnly && $("all").checked),
    );
  }
  map.on("moveend resize", arrange);
  let activeYear = year;
  let snapshotLayer;
  let snapshotBounds;
  let seatsOnly = false,
    selected;
  function bounds() {
    if (snapshotBounds) return snapshotBounds.pad(0.1);
    if (year === 1529) return [[36.3, 4.4], [48, 19.1]];
    return seatsOnly
      ? [
          [38, 5.6],
          [47.8, 16],
        ]
      : [
          [36.3, 4.4],
          [47.7, 19.1],
        ];
  }
  if (year === 1454) generalizeVenetianCoast(atlas);
  basemap(map, atlas, coverage);
  const casing = renderer("edge-casing");
  const core = renderer("edges");
  const borders = borderBuilder(atlas, casing, core);
  const fills = renderer("territories");
  function clearSelection() {
    selected?.getElement()?.classList.remove("selected");
    selected = undefined;
    $("profile").hidden = true;
    $("profile-content").replaceChildren();
    $("info").textContent = "";
  }
  $("dismiss").onclick = clearSelection;
  function select(state, layer, city, article) {
    selected?.getElement()?.classList.remove("selected");
    selected = layer;
    layer.getElement()?.classList.add("selected");
    showPanel();
    $("profile").style.setProperty("--state", state.color);
    $("profile-content").replaceChildren(profileContent(state, city, article));
    $("profile").hidden = false;
    $("profile-content").scrollTop = 0;
    $("info").textContent = (city || state.name) + " · " + state.profile.ruler;
  }
  function show(layer, visible) {
    if (visible && !map.hasLayer(layer)) layer.addTo(map);
    if (!visible && map.hasLayer(layer)) layer.remove();
  }
  function refresh() {
    let count = 0;
    const all = $("all").checked;
    const capitalsOnly = seatsOnly || $("capitals").checked;
    for (const state of states.values()) {
      const enabled = activeYear === year && state.toggle.checked;
      if (enabled) count++;
      show(state.layer, enabled && !seatsOnly);
      show(state.edges, enabled && !seatsOnly);
      for (const { marker, capital } of state.cities) {
        show(
          marker,
          enabled && (capital || (!capitalsOnly && (all || map.getZoom() >= 8))),
        );
      }
    }
    if (selected && !map.hasLayer(selected)) clearSelection();
    arrange();
    $("count").textContent = count + " / " + states.size;
  }
  function mode(value) {
    seatsOnly = value;
    $("territories").setAttribute("aria-pressed", !value);
    $("seats").setAttribute("aria-pressed", value);
    $("opacity").disabled = value;
    $("all").disabled = value;
    $("capitals").disabled = value;
    clearSelection();
    refresh();
  }
  $("territories").onclick = () => mode(false);
  $("seats").onclick = () => mode(true);
  function reveal(state) {
    state.toggle.checked = true;
    refresh();
  }
  for (const geometry of atlas.objects.regions.geometries) {
    if (!geometry.properties?.name) continue;
    const { name, color } = geometry.properties;
    const layer = L.GeoJSON.geometryToLayer(topojson.feature(atlas, geometry), {
      pane: "territories",
      renderer: fills,
      smoothFactor: 0,
      stroke: false,
      fillColor: color,
      fillOpacity: +$("opacity").value,
    });
    const state = {
      ...geometry.properties,
      layer,
      edges: borders(geometry),
      cities: [],
    };
    states.set(name, state);
    layer.bindTooltip(name, { sticky: true });
    layer.on("click", (event) => {
      layer.closeTooltip();
      select(state, layer);
      map.panInside(event.latlng, { padding: [24, 24], animate: false });
    });
    state.focus = () => {
      if (seatsOnly) return state.capital.focus();
      reveal(state);
      select(state, layer);
      map.fitBounds(layer.getBounds(), { maxZoom: 10 });
    };
    entries.push([name, state.focus]);
  }
  const savedPanel = parameters.get("panel");
  const initialPanel = savedPanel === null ? undefined : savedPanel === "open";
  const showPanel = setupPanel(map, states, refresh, initialPanel);
  fitViewportInsideRegion();
  const savedView = parameters.get("view")?.split(",").map(Number);
  if (savedView?.length === 3 && savedView.every(Number.isFinite)
      && coverage.contains(savedView.slice(0, 2))) {
    map.setView(savedView.slice(0, 2), savedView[2], { animate: false });
  } else {
    map.fitBounds(bounds());
  }
  for (const { properties, geometry } of cities.features) {
    const { name, major, wikipedia } = properties;
    const state = states.get(properties.state);
    const capital = name === state.seat;
    const position = L.GeoJSON.coordsToLatLng(geometry.coordinates);
    const marker = capital
      ? L.marker(position, {
          pane: "places",
          title: name,
          icon: L.divIcon({
            className: "capital",
            iconSize: [22, 22],
            html: '<span aria-hidden="true" style="background-color:' + state.color + '"></span>',
          }),
        })
      : L.circleMarker(position, {
          pane: "places",
          radius: major ? 4 : 2.8,
          color: "#15191f",
          weight: 1,
          fillColor: "#fff7df",
          fillOpacity: 1,
        });
    marker.bindTooltip(name, {
      permanent: true,
      direction: "right",
      className: "citylabel",
      offset: [capital ? 12 : 5, 0],
    });
    const choose = () => select(state, marker, name, wikipedia);
    marker.on("click", () => {
      choose();
      map.panInside(position, { padding: [24, 24], animate: false });
    });
    const city = {
      major,
      marker,
      capital,
      focus() {
        if (!capital) {
          $("capitals").checked = false;
          if (seatsOnly) mode(false);
        }
        reveal(state);
        map.setView(position, 10);
        choose();
      },
    };
    state.cities.push(city);
    if (capital) state.capital = city;
    entries.push([name, city.focus]);
  }
  setupControls(map, bounds, states, refresh, clearSelection);
  setupSearch(entries);
  const settings = $("no-labels");
  settings.onchange = () => {
    $("map").classList.toggle("hide-labels", settings.checked);
    for (const state of states.values()) state.layer.closeTooltip();
    arrange();
  };
  settings.checked = parameters.get("hideLabels") === "1";
  settings.onchange();
  const yearButtons = [...document.querySelectorAll("[data-year]")];
  for (const button of yearButtons)
    button.setAttribute("aria-pressed", Number(button.dataset.year) === year);
  let timelineRequest;
  const territoryRequests = new Map();
  let requestedYear = year;

  function addSnapshotEntry(layer, title, subtitle, description, url, color, position) {
    function open() {
      clearSelection();
      selected = layer;
      layer?.getElement()?.classList.add("selected");
      showPanel();
      $("profile").style.setProperty("--state", color);
      const heading = document.createElement("strong");
      heading.className = "profile-title";
      heading.textContent = title;
      const date = document.createElement("div");
      date.className = "profile-office";
      date.textContent = subtitle;
      const summary = document.createElement("div");
      summary.className = "profile-summary";
      summary.textContent = description;
      const source = document.createElement("a");
      source.className = "profile-link";
      source.href = url;
      source.textContent = "Historical source";
      source.target = "_blank";
      source.rel = "noopener noreferrer";
      $("profile-content").replaceChildren(heading, date, summary, source);
      $("profile").hidden = false;
      $("profile-content").scrollTop = 0;
      $("info").textContent = title;
    }
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = title;
    button.onclick = () => {
      open();
      const target = position ?? layer?.getLatLng?.();
      if (target) map.panTo(target, { animate: false });
    };
    $("events").append(button);
    return open;
  }

  function navigateYear(next) {
    const url = new URL(location.href);
    if (next === 1454) url.searchParams.delete("year");
    else url.searchParams.set("year", next);
    if (settings.checked) url.searchParams.set("hideLabels", "1");
    else url.searchParams.delete("hideLabels");
    const center = map.getCenter();
    url.searchParams.set("view", [center.lat, center.lng, map.getZoom()].join(","));
    url.searchParams.set("panel", $("panel").hidden ? "closed" : "open");
    location.assign(url);
  }

  function loadTimeline() {
    timelineRequest ??= fetch(`./data/timeline.json${releaseQuery}`).then(response => {
      if (!response.ok) throw Error("Timeline unavailable");
      return response.json();
    }).catch(error => {
      timelineRequest = undefined;
      throw error;
    });
    return timelineRequest;
  }

  async function chooseYear(next) {
    if ((next === 1529 || year === 1529) && next !== year) {
      navigateYear(next);
      return;
    }
    requestedYear = next;
    let snapshot;
    let territories;
    if (next !== year) {
      try {
        if (!territoryRequests.has(next)) {
          territoryRequests.set(next, fetch(`./data/${next}/territories.geojson${releaseQuery}`)
            .then(response => {
              if (!response.ok) throw Error(`${next} territories unavailable`);
              return response.json();
            }));
        }
        const [timeline, geometry] = await Promise.all([
          loadTimeline(), territoryRequests.get(next),
        ]);
        snapshot = timeline[next];
        territories = geometry;
      } catch {
        timelineRequest = undefined;
        territoryRequests.delete(next);
        if (requestedYear === next) {
          status.textContent = "This historical view could not be loaded.";
          status.hidden = false;
        }
        return;
      }
    }
    if (requestedYear !== next) return;
    status.hidden = true;
    if (next === activeYear) return;
    activeYear = next;
    clearSelection();
    snapshotLayer?.remove();
    snapshotLayer = undefined;
    snapshotBounds = undefined;
    document.body.classList.toggle("event-view", Boolean(snapshot));
    $("events").hidden = !snapshot;
    $("events").replaceChildren();
    const panelName = territories ? "States and events" : snapshot ? "Events" : "States";
    $("panel-title").textContent = panelName;
    $("open").setAttribute("aria-label", "Open " + panelName.toLowerCase());
    $("open-panel-label").textContent = panelName;
    $("map-caption").textContent = snapshot ? `${snapshot.title} · ${next}` : `${yearTitle} · ${year}`;
    for (const button of yearButtons)
      button.setAttribute("aria-pressed", Number(button.dataset.year) === next);

    if (snapshot) {
      snapshotLayer = L.featureGroup().addTo(map);
      snapshotBounds = L.latLngBounds();
      for (const event of snapshot.events) {
        const marker = L.marker(event.position, {
          pane: "places",
          title: event.place,
          icon: L.divIcon({
            className: "capital",
            iconSize: [22, 22],
            html: '<span aria-hidden="true" style="background-color:#327654"></span>',
          }),
        }).bindTooltip(event.place, {
          permanent: true, direction: "right", offset: [12, 0],
          className: "citylabel event-label",
        }).addTo(snapshotLayer);
        const openEvent = addSnapshotEntry(marker, event.title,
          `${event.place} · ${event.date}`, event.summary, event.source, "#56d998");
        marker.on("click", openEvent);
      }
      if (territories) {
        for (const feature of territories.features) {
          const { name, ruler, color, summary, source } = feature.properties;
          L.geoJSON(feature, {
            renderer: casing, pane: "edge-casing", interactive: false,
            color: "#000", weight: 3, fill: false,
          }).addTo(snapshotLayer);
          L.geoJSON(feature, {
            renderer: core, pane: "edges", interactive: false,
            color: "#fff", weight: 1, fill: false,
          }).addTo(snapshotLayer);
          const region = L.GeoJSON.geometryToLayer(feature, {
            renderer: fills, pane: "territories", stroke: false, fillColor: color,
            fillOpacity: Number($("opacity").value),
          }).addTo(snapshotLayer);
          snapshotBounds.extend(region.getBounds());
          region.on("click", addSnapshotEntry(region, name, ruler, summary, source, color));
        }
      }
      const note = document.createElement("p");
      note.textContent = `Selected states in ${next}. Borders are approximate. Uncoloured areas are outside this reconstruction.`;
      $("events").prepend(note);
    }
    refresh();
  }
  for (const button of yearButtons)
    button.onclick = () => chooseYear(Number(button.dataset.year));
  if (initialView === 1402) chooseYear(1402);

  if (year === 1529) {
    const events = $("historical-events");
    events.append($("events"));
    events.hidden = false;
    events.ontoggle = async () => {
      if (!events.open || !$("events").hidden) return;
      try {
        const timeline = await loadTimeline();
        if (!$("events").hidden) return;
        $("events").replaceChildren();
        for (const event of timeline[year].events) {
          addSnapshotEntry(undefined, event.title, `${event.place} · ${event.date}`,
            event.summary, event.source, "#56d998", event.position);
        }
        $("events").hidden = false;
      } catch {
        status.textContent = "The 1529 events could not be loaded.";
        status.hidden = false;
      }
    };
  }

}
loadMap()
  .then(render)
  .catch((error) => {
    status.hidden = false;
    status.textContent =
      "Could not load the atlas. Check the data files and serve over HTTP.";
    console.error(error);
  });
