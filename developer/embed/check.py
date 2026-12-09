from playwright.sync_api import sync_playwright
from shutil import which

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=which("chromium"), args=["--no-sandbox"])
    page = browser.new_page()
    for width in (240, 320, 640):
        for model in ("gpt-4o-mini", "gpt-4.1-mini"):
            page.set_content(f'<iframe title="Model pricing" width="{width}" height="264" src="http://127.0.0.1:3101/embed/openai/{model}/"></iframe>')
            frame = page.frames[1]
            assert frame.get_by_role("heading", name="openai/" + model).is_visible()
            assert frame.locator("html").get_attribute("lang") == "en"
            assert frame.evaluate("document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight")
            page.keyboard.press("Tab")
            assert frame.get_by_role("link", name="Provider pricing").evaluate("a => a === document.activeElement")
            page.keyboard.press("Tab")
            assert frame.get_by_role("link", name="TokenCostsAI details").evaluate("a => a === document.activeElement")
            assert frame.locator("script").count() == 0
    browser.close()
print("Passed six iframe layouts, accessible names and keyboard source links.")
