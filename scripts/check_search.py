#!/usr/bin/env python3
"""Browser regression tests for search, skip links and mobile drawer focus."""
import argparse
import json
import shutil
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--url", default="http://127.0.0.1:8876")
parser.add_argument("--chrome", default=shutil.which("google-chrome"))
args = parser.parse_args()
INDEX = [{"title": "Seraphina hotfire", "text": "October 4 test data", "location": "Seraphina/oct-4-hotfire/"},
         {"title": "Sponsors", "text": "MACH partners", "location": "sponsors/"}]
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=args.chrome, args=["--no-sandbox"])
    context = browser.new_context()
    page = context.new_page()
    pending = []
    page.route("**/search.json", lambda route: pending.append(route))
    page.goto(args.url + "/team/", wait_until="domcontentloaded")
    opener = page.locator('.md-header [data-md-component="logo"]')
    opener.focus()
    assert page.locator("[data-mach-search-open]").count() == 0
    page.keyboard.press("Control+k")
    query = page.locator("[data-mach-search-input]")
    query.fill("Seraphina")
    page.wait_for_timeout(50)
    query.fill("")
    assert len(pending) == 1
    pending[0].fulfill(json=INDEX)
    page.wait_for_timeout(150)
    assert page.locator("[data-mach-search-status]").inner_text() == "Type to search"
    assert page.locator("[data-mach-search-results] li").count() == 0
    query.fill("Sponsors")
    page.wait_for_function('()=>document.querySelector("[data-mach-search-status]").textContent === "1 result"')
    assert page.locator("[data-mach-search-results] a").inner_text().startswith("Sponsors")
    page.keyboard.press("Escape")
    assert opener.evaluate("e=>e===document.activeElement")
    context.close()

    context = browser.new_context()
    page = context.new_page()
    requests = []
    def serve(route):
        requests.append(route)
        route.fulfill(status=503, body="Temporary failure") if len(requests) == 1 else route.fulfill(json=INDEX)
    page.route("**/search.json", serve)
    page.goto(args.url + "/team/", wait_until="domcontentloaded")
    page.keyboard.press("Control+k")
    page.locator("[data-mach-search-input]").fill("Seraphina")
    page.wait_for_function('()=>document.querySelector("[data-mach-search-status]").textContent.startsWith("Search is unavailable")')
    page.keyboard.press("Escape")
    page.keyboard.press("Control+k")
    page.locator("[data-mach-search-input]").fill("Seraphina")
    page.wait_for_function('()=>document.querySelector("[data-mach-search-status]").textContent === "1 result"')
    assert len(requests) == 2
    assert page.locator("[data-mach-search-results] a").get_attribute("href") == "/Seraphina/oct-4-hotfire/"
    context.close()

    # Closing a modal during its pending request must not leave stale content.
    context = browser.new_context()
    page = context.new_page()
    pending = []
    page.route("**/search.json", lambda route: pending.append(route))
    page.goto(args.url + "/team/", wait_until="domcontentloaded")
    page.keyboard.press("Control+k")
    page.locator("[data-mach-search-input]").fill("Seraphina")
    page.wait_for_timeout(50)
    page.keyboard.press("Escape")
    pending[0].fulfill(json=INDEX)
    page.wait_for_timeout(150)
    assert page.locator("[data-mach-search-results] li").count() == 0
    page.keyboard.press("Control+k")
    page.locator("[data-mach-search-input]").fill("Sponsors")
    page.wait_for_function('()=>document.querySelector("[data-mach-search-results] a")?.textContent.startsWith("Sponsors")')
    page.locator("[data-mach-search-results] a").click()
    page.wait_for_url(args.url + "/sponsors/")
    page.wait_for_function("document.querySelector('h1#sponsors') && document.activeElement.id === '__skip'")
    assert page.locator("#mach-search-dialog").is_hidden()
    assert not page.locator("body.mach-search-open").count()
    context.close()

    context = browser.new_context(viewport={"width": 390, "height": 844})
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route("**/search.json", lambda route: route.fulfill(json=[
        {"title": "Team", "location": "team/"}, {"title": "Leads", "location": "team/#leads"}
    ]))
    page.goto(args.url + "/", wait_until="domcontentloaded")
    page.keyboard.press("Tab")
    page.keyboard.press("Enter")
    page.wait_for_function("document.activeElement.id === '__skip'")
    page.keyboard.press("Tab")
    assert page.locator("[data-hero-motion]").evaluate("e => e === document.activeElement")

    for title, target in [("Team", "__skip"), ("Leads", "leads")]:
        page.keyboard.press("/")
        page.locator("[data-mach-search-input]").fill(title)
        result = page.locator("[data-mach-search-results] a").filter(has_text=title)
        result.press("Enter")
        page.wait_for_function("id => document.querySelector('#leads') && document.activeElement.id === id", arg=target)
        assert page.locator("#mach-search-dialog").is_hidden()
        assert not page.locator("body.mach-search-open").count()

    toggle = page.locator("[data-mach-drawer-toggle]")
    page.locator(".md-header .md-logo").focus()
    page.keyboard.press("Tab")
    assert page.evaluate("!!document.activeElement.closest('main .md-content')")
    toggle.press("Enter")
    assert page.evaluate("!!document.activeElement.closest('.md-nav--primary')")
    page.keyboard.press("Escape")
    assert toggle.evaluate("e => e === document.activeElement")
    assert not errors, errors
    context.close()
    browser.close()
print(json.dumps({"search": "delayed clearing, new queries, transient retry, close/reopen and focus passed"}))
