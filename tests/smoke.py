"""Run against a locally served checkout without downloading public map tiles."""
import sys
from playwright.sync_api import sync_playwright, expect


def check(browser, width, height):
    page = browser.new_page(viewport={"width": width, "height": height})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route("https://tile.openstreetmap.org/**", lambda route: route.abort())
    page.goto(sys.argv[1])
    find = page.locator
    expect(find("#legend button")).to_have_count(26)
    expect(find("path.leaflet-interactive")).to_have_count(199)
    expect(find(".citylabel")).to_have_count(16)
    assert page.evaluate("document.body.scrollWidth <= innerWidth")
    panel = find(".zoompanel").bounding_box()
    assert panel["x"] >= 0 and panel["x"] + panel["width"] <= width
    expect(find("#status")).to_be_visible()
    initial = find("#level").inner_text()
    find("path.leaflet-interactive").first.dispatch_event("click")
    expect(find("#info")).to_have_text("Lordship of Carpi")
    find("path.leaflet-interactive").last.dispatch_event("click")
    expect(find("#info")).to_have_text("Nuoro · city")
    find("#reset").click()
    find("#all").check()
    expect(find(".citylabel")).to_have_count(173)
    find("#all").uncheck()
    find("#opacity").fill("0.2")
    expect(find("path[fill-opacity='0.2']")).to_have_count(26)
    find("#zoom").fill("8")
    expect(find(".citylabel")).to_have_count(173)
    find("#plus").click()
    expect(find("#level")).to_have_text("9.00")
    find("#minus").click()
    expect(find("#level")).to_have_text("8.00")
    find("#legend button").filter(has_text="Duchy of Milan").click()
    expect(find("#info")).to_have_text("Duchy of Milan")
    for query, result in [("papal states", "Papal States"), ("rome", "Rome")]:
        find("#q").fill(query)
        find("#results").get_by_role("button", name=result, exact=True).click()
        expect(find(".leaflet-popup-content").last).to_contain_text(result)
        if result == "Papal States":
            expect(find(".leaflet-popup-content").last).to_contain_text("Pontecorvo")
    expect(find("#info")).to_have_text("Rome · city")
    find("#reset").click()
    expect(find("#level")).to_have_text(initial)
    page.wait_for_timeout(400)
    find("#map").hover()
    page.mouse.wheel(0, -240)
    expect(find("#level")).not_to_have_text(initial)
    page.wait_for_timeout(400)
    pane = find(".leaflet-map-pane")
    before = pane.get_attribute("style")
    box = find("#map").bounding_box()
    page.mouse.move(box["x"] + 40, box["y"] + 140)
    page.mouse.down()
    page.mouse.move(width // 2 + 80, height // 2, steps=12)
    page.mouse.up()
    assert pane.get_attribute("style") != before
    assert not errors, errors
    print(f"Passed at {width} x {height}")
    page.close()


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path="/usr/bin/chromium")
    check(browser, 1280, 800)
    check(browser, 360, 740)
    browser.close()
