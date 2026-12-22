"""Exercise the atlas at desktop and mobile sizes, with no third-party requests."""
import sys
from playwright.sync_api import sync_playwright, expect


def check(browser, width, height):
    page = browser.new_page(viewport={"width": width, "height": height})
    errors, remote = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("request", lambda r: remote.append(r.url) if not r.url.startswith(sys.argv[1]) else None)
    if width < 650:
        page.add_init_script("window.DecompressionStream = undefined")
        page.add_init_script("window.OffscreenCanvas = undefined")
    assets = []
    page.on("request", lambda request: assets.append(request.url))
    page.add_init_script("""
        document.addEventListener("DOMContentLoaded", () => {
            L.Map.addInitHook(function () { window.testMap = this; });
        });
    """)
    page.goto(sys.argv[1] + "?year=1402")
    expect(page.locator('[data-year="1402"]')).to_have_count(0)
    expect(page.locator('[data-year="1454"]')).to_have_attribute("aria-pressed", "true")
    find = page.locator

    def panel(show):
        if find("#panel").is_visible() != show:
            find("#open" if show else "#close").click()
        expect(find("#panel")).to_be_visible(visible=show)

    def set_map_view():
        page.evaluate("""() => {
            window.mapBeforeDateSwitch = testMap;
            testMap.setView([44.4, 11.6], 7.25, { animate: false });
        }""")
        return map_view()

    def map_view():
        return page.evaluate("""() => {
            const center = testMap.getCenter();
            return [center.lat, center.lng, testMap.getZoom()];
        }""")

    def assert_map_view(expected):
        assert page.evaluate("window.mapBeforeDateSwitch === testMap")
        actual = map_view()
        assert actual[2] == expected[2], (expected, actual)
        assert all(abs(a - b) < 1e-5 for a, b in zip(actual[:2], expected[:2])), (expected, actual)

    def search(query, result):
        panel(True)
        find("#q").fill(query)
        find("#results").get_by_role("button", name=result, exact=True).click()
        expect(find("#profile-content").last).to_contain_text(result)

    regions = find(".leaflet-territories-pane path")
    cities = find(".leaflet-places-pane .leaflet-interactive")
    expect(find("#legend button")).to_have_count(26)
    expect(regions).to_have_count(26)
    assert page.evaluate("""() => {
        const center = testMap.getCenter();
        const bounds = testMap.getBounds();
        return center.distanceTo([41.893, 12.482]) < 3000 &&
            bounds.contains([46.9, 7.0]) && bounds.contains([36.6, 15.1]) &&
            bounds.contains([40.0, 8.15]) && bounds.contains([40.2, 18.5]);
    }""")
    # Old CSS with the new markup produced a zero-height map and giant icons.
    assert find("#map").bounding_box()["height"] >= height * 0.9
    expect(find(".brand svg")).to_have_count(0)
    expect(find("h1")).to_have_text("Carte Italia")
    release = page.title().split(" · v")[-1]
    for url in assets:
        relative = url.removeprefix(sys.argv[1])
        if relative.startswith(("css/", "js/", "data/")):
            assert relative.endswith("?v=" + release), relative
    expect(find("#capitals")).not_to_be_checked()
    expect(cities).to_have_count(26)
    expect(find(".capital")).to_have_count(26)
    expect(find(".citylabel").get_by_text("Rome", exact=True)).to_be_visible()
    expect(find("#status")).to_be_hidden()
    # Click a filled territory away from the controls, without using the legend.
    panel(False)
    point = page.evaluate("""() => {
        for (let y = 130; y < innerHeight - 130; y += 8)
            for (let x = 40; x < innerWidth - 40; x += 8)
                if (document.elementFromPoint(x, y)?.matches(".leaflet-territories-pane path"))
                    return {x, y};
    }""")
    assert point
    page.mouse.click(point["x"], point["y"])
    expect(find("#panel #profile")).to_be_visible()
    expect(find(".leaflet-popup")).to_have_count(0)
    assert find("#profile").bounding_box()["height"] <= height / 3
    assert find("#profile").bounding_box()["y"] < find("#q").bounding_box()["y"]
    expect(find(".profile-office")).to_contain_text("9 April 1454")
    expect(find(".profile-ruler")).to_be_visible()
    expect(find(".profile-summary")).to_be_visible()
    panel(False)
    panel(True)
    expect(find("#profile")).to_be_visible()
    find("#dismiss").click()
    expect(find("#profile")).to_be_hidden()
    expect(find("#panel")).to_be_visible()
    panel(False)
    find("#reset").click()
    assert page.evaluate("document.body.scrollWidth <= innerWidth")
    assert find(".leaflet-relief-pane img").evaluate("img => img.naturalWidth > 0")
    borders = find(".state-border")
    expect(borders).not_to_have_count(0)
    assert borders.evaluate_all("paths => paths.every(p => !p.hasAttribute('stroke-dasharray'))")
    assert page.evaluate("""() => {
        const casing = document.querySelector(".leaflet-edge-casing-pane");
        const core = document.querySelector(".leaflet-edges-pane");
        const strokes = (pane, color, weight) => [...pane.querySelectorAll(".state-border")]
            .filter(path => path.getAttribute("stroke") === color &&
                            path.getAttribute("stroke-width") === weight)
            .map(path => path.getAttribute("d")).sort();
        const black = strokes(casing, "#000000", "3");
        const white = strokes(core, "#ffffff", "1");
        return black.length > 0 && JSON.stringify(black) === JSON.stringify(white) &&
            black.length + white.length === document.querySelectorAll(".state-border").length &&
            Number(core.style.zIndex) > Number(casing.style.zIndex);
    }""")
    assert find(".shoreline").evaluate_all("paths => paths.some(p => p.getAttribute('d').includes('Q'))")
    assert page.evaluate("""() => {
        let land, shoreline;
        testMap.eachLayer(layer => {
            if (layer.options?.className === "coast" && layer.toGeoJSON().features)
                land = layer.toGeoJSON().features[0].geometry.coordinates;
            if (layer.options?.shoreline && layer.toGeoJSON().features)
                shoreline = layer.toGeoJSON().features[0].geometry.coordinates;
        });
        return land.some(polygon => polygon.length > 1) && shoreline.length === land.length;
    }""")
    assert find(".state-border:not(.shoreline)").evaluate_all(
        "paths => paths.every(p => !p.getAttribute('d').includes('Q'))")
    initial = find("#level").inner_text()
    panel(True)
    expect(find("#legend button").first).to_contain_text("Asti")
    expect(find("#legend button").last).to_contain_text("Venice")
    find("#sort").select_option("type")
    types = find("#legend small").all_text_contents()
    assert types == sorted(types)
    find("#hide-states").click()
    expect(regions).to_have_count(0)
    expect(find(".coast")).to_have_count(1)
    expect(borders).to_have_count(0)
    for label in ["Duchy of Milan", "Republic of Florence"]:
        page.get_by_label("Show " + label, exact=True).check()
    find("#sort").select_option("region")
    expect(find("#legend input:checked")).to_have_count(2)
    expect(regions).to_have_count(2)
    panel(False)
    find("#seats").click()
    expect(regions).to_have_count(0)
    expect(find(".capital")).to_have_count(2)
    expect(find(".capital[title=Florence]")).to_have_count(1)
    square = find(".capital[title=Florence] span")
    expect(square).to_have_css("width", "12px")
    expect(square).to_have_css("height", "12px")
    find(".capital[title=Florence]").click()
    expect(find(".profile-ruler")).to_have_text("Cosimo de’ Medici")
    expect(find(".profile-summary")).to_contain_text("Signoria")
    expect(find("#profile-content a").last).to_have_attribute(
        "href", "https://en.wikipedia.org/wiki/Florence")
    panel(False)
    find("#territories").click()
    find("#reset").click()
    expect(cities).to_have_count(2)
    find("#settings summary").click()
    find("#basemap").select_option("plain")
    expect(find(".leaflet-relief-pane img")).to_have_count(0)
    find("#basemap").select_option("terrain")
    expect(find(".leaflet-relief-pane img")).to_have_count(1)
    find("#capitals").check()
    expect(regions).to_have_count(2)
    expect(cities).to_have_count(2)
    expect(find(".capital")).to_have_count(2)
    find("#zoom").fill("9")
    expect(cities).to_have_count(2)
    find("#reset").click()
    find("#opacity").fill("0.2")
    expect(find("path[fill-opacity='0.2']")).to_have_count(2)
    find("#all").check()
    expect(find("#capitals")).not_to_be_checked()
    expect(find(".citylabel").filter(has_text="Rome")).to_have_count(0)
    expect(find(".citylabel").filter(has_text="Florence")).to_be_visible()
    find("#settings summary").click()
    panel(True)
    find("#show-states").click()
    expect(cities).to_have_count(175)
    expect(find(".citylabel")).to_have_count(175)
    panel(False)
    find("#settings summary").click()
    find("#all").uncheck()
    find("#settings summary").click()
    expect(cities).to_have_count(26)
    find("#seats").click()
    expect(cities).to_have_count(26)
    expect(find(".capital")).to_have_count(26)
    search("pisa", "Pisa")
    expect(find("#territories")).to_have_attribute("aria-pressed", "true")
    expect(find("#profile-content a").last).to_have_attribute(
        "href", "https://en.wikipedia.org/wiki/Pisa")
    panel(True)
    find("#legend").get_by_role("button", name="Duchy of Milan").click()
    expect(find("#info")).to_have_text("Duchy of Milan · Francesco Sforza")
    expect(find(".profile-ruler")).to_have_text("Francesco Sforza")
    expect(find(".profile-seat")).to_contain_text("Milan")
    page.get_by_label("Show Duchy of Milan", exact=True).uncheck()
    expect(find("#profile")).to_be_hidden()
    page.get_by_label("Show Duchy of Milan", exact=True).check()
    search("papal states", "Papal States")
    expect(find("#profile-content").last).to_contain_text("Pontecorvo")
    expect(find(".profile-ruler")).to_have_text("Nicholas V")
    find("#profile-content").evaluate("node => node.scrollTop = node.scrollHeight")
    expect(find(".profile-title")).to_be_in_viewport()
    search("rome", "Rome")
    assert find("#profile-content").evaluate("node => node.scrollTop") == 0
    expect(find("#info")).to_have_text("Rome · Nicholas V")
    expect(find(".leaflet-popup")).to_have_count(0)
    panel(False)
    find("#reset").click()
    expect(find("#level")).to_have_text(initial)
    find("#zoom").fill("8")
    expect(cities).to_have_count(175)
    find("#plus").click()
    expect(find("#level")).to_have_text("9.00")
    find("#minus").click()
    expect(find("#level")).to_have_text("8.00")
    find("#reset").click()
    find("#map").hover()
    page.mouse.wheel(0, -240)
    expect(find("#level")).not_to_have_text(initial)
    page.wait_for_timeout(400)
    pane = find(".leaflet-map-pane")
    before = pane.get_attribute("style")
    page.mouse.move(45, 240)
    page.mouse.down()
    page.mouse.move(155, 285, steps=12)
    page.mouse.up()
    assert pane.get_attribute("style") != before
    assert not remote, remote
    assert not any("streets.js" in url or "decoder.js" in url for url in assets)
    # Move beyond the original SVG buffer without releasing the pointer.
    page.mouse.move(45, 300)
    page.mouse.down()
    page.mouse.move(width - 45, 300, steps=18)
    page.wait_for_function("""() => {
        const view = document.querySelector("#map").getBoundingClientRect();
        return ["territories", "edges", "overlay"].every(name => {
            const box = document.querySelector(".leaflet-" + name + "-pane svg")
                .getBoundingClientRect();
            return box.left <= view.left && box.right >= view.right &&
                   box.top <= view.top && box.bottom >= view.bottom;
        });
    }""")
    page.mouse.up()
    find("#reset").click()
    # Exercise optional network layers deterministically, including provider failure.
    tiles = "https://tiles.openfreemap.org/**"

    # A synthetic tile with a road at y=256 and a river at y=128.
    tile = bytes.fromhex("1a210a0e7472616e73706f72746174696f6e120d1802220909800480200a80380078021a1b0a087761746572776179120d1802220909800480100a8038007802")

    def tile_response(route):
        if route.request.url.endswith("/planet"):
            route.fulfill(json={"tiles": ["https://tiles.openfreemap.org/{z}/{x}/{y}.pbf"]})
        else:
            route.fulfill(body=tile, content_type="application/x-protobuf")

    page.route(tiles, tile_response)
    find("#settings summary").click()
    for style in ["dark", "light", "osm-terrain"]:
        find("#basemap").select_option(style)
        canvas = find("canvas.leaflet-tile-loaded").first
        expect(canvas).to_be_attached()
        road, river = canvas.evaluate("""canvas => {
            const ctx = canvas.getContext("2d");
            const pixel = y => ctx.getImageData(256, y, 1, 1).data.join();
            return [pixel(256) !== pixel(384), pixel(128) !== pixel(384)];
        }""")
        assert road == (style != "osm-terrain") and river, style
        expect(find(".leaflet-control-attribution")).to_contain_text("OpenStreetMap")
        expect(regions).to_have_count(26)
    page.unroute(tiles)
    page.route(tiles, lambda route: route.abort())
    find("#basemap").select_option("light")
    expect(find("#basemap")).to_have_value("terrain")
    expect(find("#base-message")).to_be_visible()
    imagery = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/**"
    tile_image = page.screenshot(clip={"x": 0, "y": 0, "width": 1, "height": 1})
    page.route(imagery, lambda route: route.fulfill(body=tile_image, content_type="image/png"))
    find("#basemap").select_option("satellite")
    expect(find(".leaflet-satellite-pane img.leaflet-tile-loaded").first).to_be_attached()
    expect(find(".leaflet-control-attribution")).to_contain_text("Esri")
    expect(regions).to_have_count(26)
    find("#basemap").select_option("plain")
    expect(find(".leaflet-satellite-pane img")).to_have_count(0)
    page.unroute(imagery)
    page.route(imagery, lambda route: route.abort())
    find("#basemap").select_option("satellite")
    find("#plus").click()  # Request fresh tiles beyond the browser image cache.
    expect(find("#basemap")).to_have_value("terrain")
    find("#no-labels").check()
    expect(find(".citylabel:visible")).to_have_count(0)
    find("#basemap").select_option("plain")
    find("#opacity").fill("0.25")
    find("#all").check()
    panel(True)
    find("#sort").select_option("type")
    find("#legend").get_by_role("checkbox", name="Show Republic of Florence").uncheck()
    panel(False)
    find("#seats").click()
    expected_view = set_map_view()
    outline = find(".coast, .shoreline").evaluate_all("paths => paths.map(path => path.getAttribute('d'))")
    assert len(outline) == 3
    find('[data-year="1529"]').click()
    expect(find('[data-year="1529"]')).to_have_attribute("aria-pressed", "true")
    expect(find("#seats")).to_have_attribute("aria-pressed", "true")
    expect(regions).to_have_count(0)
    assert_map_view(expected_view)
    assert find(".coast, .shoreline").evaluate_all("paths => paths.map(path => path.getAttribute('d'))") == outline

    expect(find("#basemap")).to_have_value("plain")
    expect(find("#opacity")).to_have_value("0.25")
    expect(find("#sort")).to_have_value("type")
    expect(find("#settings")).to_have_attribute("open", "")
    expect(find("#all")).to_be_checked()
    expect(find("#no-labels")).to_be_checked()
    expect(find(".leaflet-places-pane .leaflet-interactive:visible")).to_have_count(0)
    panel(True)
    expect(find("#legend button")).to_have_count(30)
    expect(find("#legend input:checked")).to_have_count(22)
    expect(find("#legend").get_by_role("checkbox", name="Show Duchy of Milan")).to_be_checked()
    expect(find("#legend").get_by_role("checkbox", name="Show Republic of Florence")).not_to_be_checked()
    expect(find("#legend").get_by_role("checkbox", name="Show County of Guastalla")).not_to_be_checked()
    panel(False)
    find("#territories").click()
    expect(regions).to_have_count(22)
    expect(find("path[fill-opacity='0.25']")).to_have_count(22)
    panel(True)
    find("#legend").get_by_role("button", name="Duchy of Milan", exact=True).click()
    expect(find(".profile-ruler")).to_have_text("Francesco II Sforza")
    search("Parma", "Parma")
    expect(find(".profile-ruler")).to_have_text("Pope Clement VII")
    event_view = map_view()
    expect(find("#historical-events summary")).to_have_text("1529 events")
    find("#historical-events summary").click()
    for event in ["Treaty of Barcelona", "Siege of Florence", "Peace of Cambrai"]:
        find("#events").get_by_role("button", name=event, exact=True).click()
        expect(find(".profile-title")).to_have_text(event)
        assert map_view() == event_view
    expect(find(".profile-title")).to_have_text("Peace of Cambrai")
    expect(find(".profile-link")).to_have_attribute("href", "https://www.britannica.com/event/Treaty-of-Cambrai")
    find("#hide-states").click()
    expect(regions).to_have_count(0)
    find("#show-states").click()
    panel(False)
    find("#no-labels").uncheck()
    find("#settings summary").click()
    find("#seats").click()
    expect(regions).to_have_count(0)
    expect(find(".capital:visible")).to_have_count(30)
    expected_view = set_map_view()
    find('[data-year="1454"]').click()
    expect(find('[data-year="1454"]')).to_have_attribute("aria-pressed", "true")
    expect(find("#seats")).to_have_attribute("aria-pressed", "true")
    expect(find(".capital:visible")).to_have_count(26)
    assert_map_view(expected_view)
    expect(find("#historical-events summary")).to_have_text("1454 events")
    panel(True)
    expect(find("#legend").get_by_role("checkbox", name="Show Lordship of Carpi")).to_be_checked()
    event_view = map_view()
    for event in ["Peace of Lodi", "Formation of the Italian League"]:
        find("#events").get_by_role("button", name=event, exact=True).click()
        expect(find(".profile-title")).to_have_text(event)
        assert map_view() == event_view
    panel(False)
    find("#territories").click()
    expect(regions).to_have_count(26)
    # At minimum zoom, a long pan must stop inside the regional extent.
    if width >= 650:
        page.set_viewport_size({"width": 2400, "height": 1000})
        page.wait_for_function("Number(document.querySelector('#zoom').min) > 4")
    for dx, dy in [(15000, -15000), (-15000, 15000)]:
        result = page.evaluate("""([dx, dy]) => {
            const map = window.testMap;
            map.setZoom(map.getMinZoom(), { animate: false });
            map.panBy([dx, dy], { animate: false });
            const bounds = map.getBounds();
            return [bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth()];
        }""", [dx, dy])
        west, south, east, north = result
        # Leaflet rounds projected bounds to the nearest pixel.
        assert -32.1 <= west < east <= 62.1 and 17.9 <= south < north <= 72.1, result
    assert not any("/data/1402/" in url for url in assets)
    assert not errors, errors
    print(f"Passed at {width} x {height}")
    page.close()


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path="/usr/bin/chromium")
    check(browser, 1280, 800)
    check(browser, 360, 740)
    browser.close()
