"""Run with Python Playwright and installed Chromium from the repository root."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import environ
from pathlib import Path
from threading import Thread
import json

from playwright.sync_api import expect, sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


def visit(browser, base, viewport, output, mobile=False):
    context = browser.new_context(viewport=viewport, is_mobile=mobile, has_touch=mobile,
                                  device_scale_factor=2 if mobile else 1)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)
    page.add_init_script("""
        window.render = { drawCalls: 0 };
        for (const op of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
          const original = WebGL2RenderingContext.prototype[op];
          WebGL2RenderingContext.prototype[op] = function (...args) {
            window.render.drawCalls++;
            return original.apply(this, args);
          };
        }
    """)
    page.goto(base + "/")
    expect(page).to_have_url(base + "/immersive.html")
    loading = page.locator("#loading")
    expect(loading).to_be_hidden(timeout=20000)
    stage = page.locator("#stage")
    expect(stage.locator("canvas")).to_be_visible()
    if output:
        page.screenshot(path=output / ("portrait.png" if mobile else "overview.png"))
    assert stage.bounding_box()["height"] >= 190
    expect(page.locator("#room")).to_have_value("overview")
    initial_draws = page.evaluate("render.drawCalls")
    assert initial_draws > 0
    page.wait_for_timeout(250)
    assert initial_draws == page.evaluate("render.drawCalls"), "idle WebGL still renders"

    def click(selector):
        button = page.locator(selector)
        if mobile:
            button.tap()
        else:
            button.click()

    click("#roof")
    expect(page.locator("#roof")).to_have_attribute("aria-pressed", "true")
    click("#roof")
    click("#tour")
    for index, room in enumerate(["Laboratório", "Lounge", "Executivo", "Jardim", "Biblioteca", "Café"], 1):
        expect(page.locator("#status")).to_have_text(f"{index}/6 · {room}")
        if output and not mobile:
            stage.screenshot(path=output / f"room-{index}.png")
        click("#next")
    expect(page.locator("#status")).to_have_text("Visita concluída · Café")
    expect(page.locator("#tour-controls")).to_be_hidden()
    click("#tour")
    click("#next")
    click("#previous")
    expect(page.locator("#status")).to_have_text("1/6 · Laboratório")
    page.locator("#room").select_option("garden")
    expect(page.locator("#tour-controls")).to_be_hidden()
    expect(page.locator("#status")).to_have_text("Jardim")

    for light in ["evening", "night", "day"]:
        before = stage.screenshot()
        page.locator("#light").select_option(light)
        assert before != stage.screenshot(), f"{light} did not change the rendered view"
        if output and not mobile:
            stage.screenshot(path=output / f"{light}.png")

    if mobile:
        session = context.new_cdp_session(page)
        rect = stage.bounding_box()
        x, y = rect["x"] + rect["width"] / 2, rect["y"] + rect["height"] * 0.45
        before = stage.screenshot()
        session.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [
            {"x": x - 35, "y": y, "id": 1}, {"x": x + 35, "y": y, "id": 2}]})
        session.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [
            {"x": x - 74, "y": y, "id": 1}, {"x": x + 74, "y": y, "id": 2}]})
        session.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        assert before != stage.screenshot(), "two-finger pinch did not change the rendered view"
        page.set_viewport_size({"width": viewport["height"], "height": viewport["width"]})
        assert stage.bounding_box()["height"] >= 185
        click("#tour")
        if output:
            page.screenshot(path=output / "landscape.png")
        click("#tour")
        click("#map")
        click("#mode")
        expect(page.locator("#status")).to_have_text("Entrada sul")
        forward = page.get_by_role("button", name="Andar para frente")
        right = page.get_by_role("button", name="Andar à direita")
        forward.tap()
        expect(forward).not_to_have_attribute("data-active", "")
        def touch_point(button):
            box = button.bounding_box()
            return {"x": box["x"] + box["width"] / 2, "y": box["y"] + box["height"] / 2, "id": 1}
        session.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [touch_point(forward)]})
        try:
            expect(forward).to_have_attribute("data-active", "")
            expect(page.locator("#status")).to_have_text("Laboratório", timeout=8000)
            session.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [touch_point(right)]})
            expect(right).to_have_attribute("data-active", "")
            expect(forward).not_to_have_attribute("data-active", "")
        finally:
            session.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        expect(right).not_to_have_attribute("data-active", "")
        stopped = stage.screenshot()
        page.wait_for_timeout(250)
        assert stopped == stage.screenshot(), "movement continued after touch release"
    else:
        click("#map")
        click("#mode")
        expect(page.locator("#status")).to_have_text("Entrada sul")
        expect(page.locator("#mode")).to_be_focused()
        page.keyboard.down("KeyW")
        page.keyboard.down("ArrowUp")
        page.keyboard.up("KeyW")
        try:
            expect(page.locator("#status")).to_have_text("Laboratório", timeout=4000)
        finally:
            page.keyboard.up("ArrowUp")
        # The entry camera points into the aisle and clears the front edge of the worktop.
        marker = """() => {
            const map = document.querySelector('#map canvas');
            const data = map.getContext('2d').getImageData(0, 0, map.width, map.height).data;
            const rows = [];
            for (let i = 0; i < data.length; i += 4) {
              if (data[i] === 148 && data[i + 1] === 75 && data[i + 2] === 41) {
                rows.push(Math.floor(i / 4 / map.width));
              }
            }
            return rows.reduce((sum, y) => sum + y, 0) / rows.length;
        }"""
        page.keyboard.down("KeyW")
        try:
            page.wait_for_function(f"() => ({marker})() < 172", timeout=15000)
        finally:
            page.keyboard.up("KeyW")
        expect(page.get_by_role("button", name="Andar para frente")).not_to_have_attribute("data-active", "")

    click("#map")
    page.wait_for_timeout(180)
    sample = page.evaluate("""async () => {
      const next = () => new Promise(resolve => requestAnimationFrame(resolve));
      const start = await next();
      const before = render.drawCalls;
      document.querySelector('#plus').click();
      const end = await next();
      const warm = render.drawCalls - before;
      return {warmDrawCalls: warm, nextFrameMs: Math.round(end - start)};
    }""")
    assert sample["warmDrawCalls"] > 0, sample
    print(json.dumps({"viewport": viewport, "initialDrawCalls": initial_draws, **sample}))
    assert not errors, errors
    context.close()


def unavailable(browser, base, context_lost=False):
    context = browser.new_context()
    page = context.new_page()
    if context_lost:
        page.goto(base + "/immersive.html")
        expect(page.locator("#loading")).to_be_hidden(timeout=15000)
        page.locator("#stage > canvas").evaluate("""el => {
            const ext = el.getContext('webgl2').getExtension('WEBGL_lose_context');
            ext.loseContext();
            setTimeout(() => ext.restoreContext(), 700);
        }""")
        expect(page.locator("#loading")).to_contain_text("motor 3D foi interrompida")
        expect(page.locator("#loading")).to_be_hidden(timeout=8000)
        expect(page.locator("#tour")).to_be_enabled()
    else:
        page.add_init_script("""const get = HTMLCanvasElement.prototype.getContext;
           HTMLCanvasElement.prototype.getContext = function(type, ...args) {
               return type.includes('webgl') ? null : get.call(this, type, ...args);
           };""")
        page.goto(base + "/immersive.html")
        expect(page.locator("#loading")).to_contain_text("não pôde ser iniciada", timeout=15000)
        fallback = page.get_by_role("link", name="Versão estável")
        expect(fallback).to_be_visible()
        fallback.click()
        expect(page).to_have_url(base + "/Index.html.html")
    context.close()


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}"
    evidence = Path(environ["VISUAL_EVIDENCE"]) if "VISUAL_EVIDENCE" in environ else None
    if evidence:
        evidence.mkdir(exist_ok=True, parents=True)
    with sync_playwright() as driver:
        browser = driver.chromium.launch(executable_path=environ.get("CHROMIUM_PATH"),
                                         args=["--use-gl=angle", "--use-angle=swiftshader",
                                               "--enable-unsafe-swiftshader"])
        visit(browser, url, {"width": 1280, "height": 800}, evidence)
        visit(browser, url, {"width": 390, "height": 844}, evidence, mobile=True)
        unavailable(browser, url)
        unavailable(browser, url, context_lost=True)
    server.shutdown()
