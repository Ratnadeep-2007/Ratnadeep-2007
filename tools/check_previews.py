from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import re
from threading import Thread

from PIL import Image, ImageChops
from playwright.sync_api import expect, sync_playwright

from render_previews import CONCEPTS, ROOT


EDGE = Path(r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe')
PROJECTS = ('Olyder', 'Synora', 'Voice-Enabled-RAG-MSMARCO-XI', 'SpiderSmartSolution', 'urban-sound-binary-cnn')
PORTFOLIO = 'https://ratnadeep-signal-paths.vercel.app/'
LINKEDIN = 'https://www.linkedin.com/in/ratnadeep-patil/'


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


def check_files():
    for slug in CONCEPTS:
        folder = ROOT / slug
        markdown = (folder / 'README.md').read_text(encoding='utf-8')
        assert not re.search(r'<(script|iframe|style)\b', markdown, re.I), slug
        assert 'Ratnadeep Patil' in markdown and PORTFOLIO in markdown and LINKEDIN in markdown, slug
        assert all(f'https://github.com/Ratnadeep-2007/{project}' in markdown for project in PROJECTS), slug

        for mode in ('light', 'dark'):
            poster = folder / 'assets' / f'banner-{mode}.png'
            motion = folder / 'assets' / f'banner-{mode}.gif'
            assert f'./assets/{poster.name}' in markdown and f'./assets/{motion.name}' in markdown, slug
            with Image.open(motion) as gif, Image.open(poster) as png:
                assert gif.size == png.size, (slug, mode, 'mismatched dimensions')
                assert gif.n_frames > 2 and 'loop' not in gif.info, (slug, mode, 'expected one playback')
                before = gif.convert('RGB')
                milliseconds = 0
                for index in range(gif.n_frames):
                    gif.seek(index)
                    milliseconds += gif.info.get('duration', 0)
                assert 0 < milliseconds < 5000, (slug, mode, milliseconds)
                assert ImageChops.difference(before, gif.convert('RGB')).getbbox(), (slug, mode, 'frames match')
            print(f'{slug} {mode}: {milliseconds} ms, {motion.stat().st_size:,} bytes')


def browser_check():
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietHandler, directory=ROOT)) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            with sync_playwright() as driver:
                browser = driver.chromium.launch(executable_path=str(EDGE) if EDGE.exists() else None)
                base = f'http://127.0.0.1:{server.server_port}/'
                desktop = browser.new_page(viewport={'width': 1440, 'height': 900}, color_scheme='light')
                assert desktop.goto(base).ok
                expect(desktop.locator('.gallery .concept')).to_have_count(6)
                assert desktop.locator('.gallery img').evaluate_all('images => Promise.all(images.map(image => image.decode())).then(() => true)')
                for slug in CONCEPTS:
                    page = browser.new_page(viewport={'width': 390, 'height': 850}, color_scheme='light', reduced_motion='no-preference')
                    page_errors = []
                    page.on('pageerror', lambda error: page_errors.append(str(error)))
                    assert page.goto(f'{base}{slug}/preview.html').ok
                    expect(page.locator('main h1')).to_contain_text('Ratnadeep Patil')
                    links = page.locator('main a').evaluate_all('(links) => links.map(link => link.href)')
                    assert all(any(f'/{project}' in href for href in links) for project in PROJECTS), slug
                    picture = page.locator('main picture img').first
                    assert picture.evaluate('image => image.decode().then(() => image.currentSrc.endsWith("banner-light.gif"))'), slug
                    page.get_by_role('button', name='Dark', exact=True).click()
                    page.wait_for_function('document.querySelector("main picture img").currentSrc.endsWith("banner-dark.gif")')
                    page.emulate_media(reduced_motion='reduce', color_scheme='dark')
                    page.wait_for_function('document.querySelector("main picture img").currentSrc.endsWith("banner-dark.png")')
                    page.get_by_role('button', name='Light', exact=True).click()
                    page.wait_for_function('document.querySelector("main picture img").currentSrc.endsWith("banner-light.png")')
                    for width in (320,390,1024):
                        page.set_viewport_size({'width': width, 'height': 850})
                        assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), (slug, width)
                    assert not page_errors, (slug, page_errors)
                    page.close()
                desktop.set_viewport_size({'width': 320, 'height': 850})
                assert desktop.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
                desktop.close()
                browser.close()
        finally:
            server.shutdown()
            thread.join()


if __name__ == '__main__':
    check_files()
    browser_check()
    print('PASS | GitHub Markdown structure, all five project links, theme controls, reduced-motion stills, responsive previews')
