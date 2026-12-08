import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:3000'
OUT = Path(__file__).resolve().parent.parent / 'public' / 'images'
PAGES = {
    'dashboard': '/',
    'network-map': '/network-map',
    'silent-customers': '/silent-customers',
    'diagnostics': '/diagnostics',
    'predictions': '/predictions',
    'data-sources': '/data-sources',
}

OUT.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    browser = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    page = browser.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=1)
    errors = []
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    for name, path in PAGES.items():
        page.goto(BASE + path, wait_until='networkidle')
        page.wait_for_timeout(2500 if name == 'network-map' else 800)
        if name == 'silent-customers':
            page.click('tbody tr')
            page.wait_for_timeout(600)
        page.screenshot(path=str(OUT / f'{name}.png'), full_page=(name != 'network-map'))
    browser.close()
    print('console errors:', errors)
