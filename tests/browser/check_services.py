"""Exercise the packaged Services browser interface with the qualified API shape."""

import argparse
from pathlib import Path
import re

from playwright.sync_api import expect, sync_playwright

from fixture import (
    DESIGN_SERVICES, FAILED, MANAGER_REASON, RUNNING, STARTING, STOPPED, UNREADABLE, ScopedServices, serve,
)

WIDE = {"width": 1100, "height": 780}
COMPACT = {"width": 360, "height": 420}


def row(page, service):
    return page.get_by_test_id(f'row-{service["unit"]}')


def cold_start(page, mount, host):
    requests_before_ui = []

    def serve_ui(route):
        requests_before_ui.append(tuple(host.requests))
        route.continue_()

    page.route("**/assets/*.js", serve_ui)
    page.goto(f"{mount}/")
    expect(row(page, RUNNING)).to_be_visible()
    assert requests_before_ui == [()]


def partial_list(page, host):
    expect(page.get_by_test_id("list")).to_be_visible()
    services = (FAILED, UNREADABLE, STOPPED, RUNNING, STARTING)
    for service in services:
        expect(row(page, service)).to_be_visible()
    positions = [row(page, service).bounding_box()["y"] for service in services]
    assert positions == sorted(set(positions)), positions
    expect(page.get_by_test_id("count")).to_contain_text("2 running of 5")
    expect(page.get_by_test_id("partial")).to_contain_text(re.compile(r"1.*(read|unavailable|failed)", re.I))
    row(page, UNREADABLE).tap()
    expect(page.get_by_test_id("detail")).to_contain_text(UNREADABLE["error"])


def filter_keyboard(page, host):
    expect(page.get_by_test_id("list")).to_be_visible()
    expect(row(page, STARTING)).to_contain_text("Starting")
    filters = {key: page.get_by_test_id(f"filter-{key}")
               for key in ("all", "running", "stopped", "failed", "auto")}
    counts = {"all": 5, "running": 2, "stopped": 1, "failed": 1, "auto": 2}
    for key, count in counts.items():
        expect(filters[key]).to_contain_text(str(count))
    filters["running"].tap()
    expect(row(page, STARTING)).to_be_visible()
    expect(row(page, STOPPED)).to_be_hidden()
    search = page.get_by_test_id("search").locator("input")
    search.fill("INDEX")
    expect(row(page, RUNNING)).to_be_visible()
    expect(row(page, STARTING)).to_be_hidden()
    expect(filters["running"]).to_contain_text("2")
    search.fill("typo")
    expect(page.get_by_test_id("empty")).to_contain_text("No matching services", ignore_case=True)
    expect(page.get_by_test_id("empty")).to_contain_text("typo")
    search.fill("   ")
    expect(row(page, STARTING)).to_be_visible()
    search.fill("SVC2")
    expect(row(page, RUNNING)).to_be_visible()
    # The row must be reachable via the actual browser's tab order.
    result = row(page, RUNNING)
    for _ in range(20):
        if result.evaluate("el => el === document.activeElement"):
            break
        page.keyboard.press("Tab")
    expect(result).to_be_focused()
    page.keyboard.press("Enter")
    expect(page.get_by_test_id("detail")).to_contain_text(RUNNING["unit"])
    expect(result).to_have_attribute("aria-current", "true")
    expect(filters["running"]).to_have_attribute("aria-current", "true")
    search.fill("")
    filters["stopped"].tap()
    expect(row(page, STOPPED)).to_be_visible()
    expect(row(page, RUNNING)).to_be_hidden()
    expect(page.get_by_test_id("detail")).not_to_contain_text(RUNNING["unit"])


def read_only(page, host):
    expect(page.get_by_test_id("list")).to_be_visible()
    with page.expect_response(lambda response: response.url.endswith(f'/api/services/{RUNNING["unit"]}')):
        row(page, RUNNING).tap()
    detail = page.get_by_test_id("detail")
    for text in (RUNNING["unit"], "Running", RUNNING["description"], str(RUNNING["main_pid"]),
                 "Start Automatically", "Not Available", "Program"):
        expect(detail).to_contain_text(text, ignore_case=True)
    actions = detail.get_by_role("button", name=re.compile(r"^(Start|Stop|Restart|Save|Unregister|Edit)$", re.I))
    expect(actions).to_have_count(0)


def refresh(page, host):
    expect(page.get_by_test_id("list")).to_be_visible()
    row(page, RUNNING).tap()
    detail = page.get_by_test_id("detail")
    expect(detail).to_contain_text("Running")
    host.configure(available=False)
    status = page.get_by_test_id("status")
    stale = re.compile(r"stale|last (reading|known)", re.I)
    expect(status).to_contain_text(stale, timeout=7500)
    expect(row(page, RUNNING)).to_be_visible()
    expect(detail).to_contain_text(RUNNING["unit"])
    changed = dict(RUNNING, active="inactive", sub="dead", main_pid=0)
    host.configure(rows=(changed, STARTING, STOPPED))
    expect(detail).to_contain_text("Stopped", timeout=7500)
    expect(status).to_be_hidden()


def managed_fixture(page, host):
    """Provider-blocked states (NEOC-614) built against the fixture provider that can change services."""
    worker = next(service for service in DESIGN_SERVICES if service["unit"] == "index-worker")
    expect(page.get_by_test_id("count")).to_contain_text("3 running of 6")
    # The card draws no Refresh control: the list refreshes on its own (story 011).
    expect(page.get_by_test_id("refresh")).to_have_count(0)
    expect(page.get_by_test_id("filter-auto")).to_contain_text("5")
    row(page, worker).tap()
    detail = page.get_by_test_id("detail")
    for text in ("Failed", "Exited with code 1 at 09:34", "On Failure", "/opt/atlas/index-worker", "--every", "workspace"):
        expect(detail).to_contain_text(text)
    expect(detail).not_to_contain_text("does not change these settings")
    expect(page.get_by_test_id("setting-autostart")).to_have_attribute("aria-checked", "true")
    toggle = page.get_by_test_id("action-toggle")
    expect(toggle).to_have_text("Start")
    toggle.tap()
    expect(toggle).to_have_text("Stop")
    expect(row(page, worker)).to_contain_text("Running")
    expect(page.get_by_test_id("count")).to_contain_text("4 running of 6")
    page.get_by_test_id("setting-autostart").tap()
    expect(page.get_by_test_id("setting-autostart")).to_have_attribute("aria-checked", "false")
    expect(page.get_by_test_id("filter-auto")).to_contain_text("4")
    # The description reads as the card wraps it; choosing the row edits it in place and Return hands focus back.
    description = page.get_by_test_id("setting-description")
    expect(description).to_contain_text(worker["description"])
    description.tap()
    page.get_by_test_id("setting-description-field").locator("input").fill("Rebuilds the search index.")
    page.keyboard.press("Enter")
    expect(row(page, worker)).to_contain_text("Rebuilds the search index.")
    expect(description).to_contain_text("Rebuilds the search index.")
    expect(description).to_be_focused()
    page.get_by_test_id("action-restart").focus()
    page.keyboard.press("Enter")
    expect(detail).to_contain_text("Restarted just now")
    changes = [(method, path) for method, path, _ in host.requests if method != "GET"]
    assert changes == [("POST", "/api/services/index-worker/start"), ("PATCH", "/api/services/index-worker"),
                       ("PATCH", "/api/services/index-worker"), ("POST", "/api/services/index-worker/restart")], changes


def unavailable_then_empty(page, host):
    status = page.get_by_test_id("status")
    expect(status).to_contain_text("No Service Manager", ignore_case=True)
    expect(status).to_contain_text(MANAGER_REASON)
    host.configure(rows=())
    page.get_by_test_id("retry").tap()
    expect(page.get_by_test_id("empty")).to_contain_text("No Services", ignore_case=True)
    expect(status).to_be_hidden()


def compact(page, host):
    expect(page.get_by_test_id("list")).to_be_visible()
    page.get_by_test_id("filters-back").tap()
    expect(page.get_by_test_id("filters")).to_be_visible()
    page.get_by_test_id("filter-running").tap()
    expect(page.get_by_test_id("list")).to_be_visible()
    expect(page.get_by_test_id("filters")).to_be_hidden()
    row(page, RUNNING).tap()
    expect(page.get_by_test_id("detail")).to_be_visible()
    expect(page.get_by_test_id("detail")).to_contain_text(RUNNING["unit"])
    expect(page.get_by_test_id("list")).to_be_hidden()
    page.get_by_test_id("list-back").tap()
    expect(row(page, RUNNING)).to_be_visible()
    page.get_by_test_id("filters-back").tap()
    expect(page.get_by_test_id("filters")).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")


def run(browser, public_dir, check, viewport, scheme):
    host = ScopedServices(rows=DESIGN_SERVICES, capabilities=("control", "configure")) \
        if check is managed_fixture else ScopedServices()
    if check is unavailable_then_empty:
        host.configure(available=False)
    with serve(public_dir, host) as mount:
        context = browser.new_context(viewport=viewport, has_touch=True, color_scheme=scheme)
        try:
            page = context.new_page()
            page.set_default_timeout(7500)
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.on("response", lambda response: errors.append(response.url)
                    if response.status >= 400 and "/api/" not in response.url else None)
            origin = mount.removesuffix("/apps/services")

            def route_local(route):
                if route.request.url.startswith(origin + "/"):
                    route.continue_()
                else:
                    errors.append(f"External request: {route.request.url}")
                    route.abort()

            context.route("**/*", route_local)
            if check is cold_start:
                check(page, mount, host)
            else:
                page.goto(mount if check is compact else f"{mount}/")
                check(page, host)
            assert page.evaluate(f"matchMedia('(prefers-color-scheme: {scheme})').matches")
            background = page.get_by_test_id("workspace").evaluate("el => getComputedStyle(el).backgroundColor")
            red, green, blue = map(int, re.findall(r"\d+", background)[:3])
            assert (max(red, green, blue) < 128) == (scheme == "dark"), background
            assert not errors, errors
            expect(page.locator('input[type=password]')).to_have_count(0)
            assert all(auth is None for _, _, auth in host.requests), host.requests
            if not host.capabilities:
                assert all(method == "GET" for method, _, _ in host.requests), host.requests
        finally:
            context.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--browser", choices=("chromium", "webkit"), required=True)
    parser.add_argument("--public-dir", type=Path, required=True)
    parser.add_argument("--browser-executable", type=Path, help="Use an existing local browser binary")
    args = parser.parse_args()
    for relative in ("index.html", "notices.txt"):
        if not (args.public_dir / relative).is_file():
            parser.error(f"the extracted public directory is missing {relative}")
    for pattern in ("assets/*.js", "assets/*.css"):
        if len(list(args.public_dir.glob(pattern))) != 1:
            parser.error(f"the extracted public directory needs one {pattern}")
    cases = [(check, WIDE, "light") for check in (
        cold_start, partial_list, filter_keyboard, read_only, managed_fixture, refresh, unavailable_then_empty,
    )] + [(compact, COMPACT, scheme) for scheme in ("light", "dark")]
    failures = []
    with sync_playwright() as playwright:
        browser_type = getattr(playwright, args.browser)
        browser = browser_type.launch(executable_path=args.browser_executable)
        try:
            for check, viewport, scheme in cases:
                label = f"{args.browser}: {check.__name__} ({scheme})"
                try:
                    run(browser, args.public_dir, check, viewport, scheme)
                    print(f"{label} passed", flush=True)
                except Exception as failure:
                    failures.append(f"{label}\n{failure}")
        finally:
            browser.close()
    if failures:
        raise AssertionError("\n\n".join(failures))


if __name__ == "__main__":
    main()
