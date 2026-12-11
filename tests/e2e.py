"""Plays the game in an Android-sized browser.
python3 tests/e2e.py             local files, external services mocked
python3 tests/e2e.py URL         a deployed copy, real network (smoke test)
"""
import functools, http.server, io, json, math, os, struct, sys, threading, wave
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIVE = sys.argv[1] if len(sys.argv) > 1 else None
SHOTS = os.environ.get('SHOTS', '/tmp/shots')
os.makedirs(SHOTS, exist_ok=True)

TAPPER = """() => { const c = document.querySelector('#game'); const loop = () => {
  const s = abr();
  if (window.tapping && s.state === 'playing') {
    const n = s.notes.find(n => !n.done);
    if (n && s.time >= n.t - 0.012) c.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true}));
  }
  requestAnimationFrame(loop); }; window.tapping = true; loop(); }"""

def clicks(bpm=120, seconds=20, sr=22050):
    out = io.BytesIO()
    with wave.open(out, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
        step = int(sr * 60 / bpm)
        w.writeframes(b''.join(struct.pack('<h', int(20000 * math.sin(i % step / 3) * math.exp(-(i % step) / 300))) for i in range(sr * seconds)))
    return out.getvalue()

def serve():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    handler = functools.partial(Quiet, directory=ROOT)
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return f'http://127.0.0.1:{server.server_address[1]}/'

def check(label, ok, detail=''):
    print(('PASS ' if ok else 'FAIL ') + label + (f'  [{detail}]' if detail else ''))
    if not ok: check.failed += 1
check.failed = 0

def state(page): return page.evaluate('() => { const s = abr(); delete s.points; delete s.notes; return s; }')

def portraits_ok(page):
    page.wait_for_function("() => [...document.querySelectorAll('#cast img')].every(i => i.complete && i.naturalWidth > 0)", timeout=20000)
    return page.locator('#cast img').count()

def run():
    url = LIVE or serve()
    with sync_playwright() as p:
        browser = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        context = browser.new_context(**p.devices['Pixel 7'])
        page = context.new_page()
        errors, failed = [], []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: m.type == 'error' and errors.append(m.text))
        page.on('requestfailed', lambda r: failed.append(r.url))
        page.on('response', lambda r: r.status >= 400 and failed.append(f'{r.status} {r.url}'))
        mode = {'anilist': 'ok'}
        if not LIVE:
            def external(route):
                u = route.request.url
                if 'graphql.anilist.co' in u:
                    cors = {'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type'}
                    if mode['anilist'] == 'down': return route.fulfill(status=503, body='', headers=cors)
                    nodes = [{'name': {'full': f'Test Hero{i}'}, 'image': {'large': f'https://s4.anilist.co/missing{i}.jpg'}} for i in range(8)]
                    return route.fulfill(json={'data': {'Media': {'title': {'english': 'Test Series'}, 'characters': {'nodes': nodes}}}}, headers=cors)
                if 'commons.wikimedia.org' in u:
                    return route.fulfill(json={'query': {'pages': {}}}, headers={'access-control-allow-origin': '*'})
                return route.fulfill(status=404, body='')  # every portrait link is broken
            context.route(lambda u: not u.startswith(url), external)

        page.goto(url, wait_until='load')
        page.wait_for_function('() => window.abr')
        check('menu shows five portraits, none blank', portraits_ok(page) == 5)
        page.wait_for_timeout(4000)
        series = page.locator('#cast small').all_inner_texts()
        if not LIVE: check('first visit swaps in service portraits once they load', 'Test Series' in series, f'{series}')
        if LIVE:
            real = page.evaluate("() => [...document.querySelectorAll('#cast img')].filter(i => i.src.startsWith('http') && i.naturalWidth > 0).length")
            check('real portraits load on the live site', real >= 3, f'{real} of 5: {series}')
        page.screenshot(path=f'{SHOTS}/menu.png')

        page.locator('#startBtn').tap()
        page.wait_for_function("() => abr().state === 'playing' && abr().time > 0", timeout=90000)
        check('a round starts with music clock running', True, state(page)['title'])
        page.evaluate(TAPPER)
        angles = []
        for i in range(14):
            page.wait_for_timeout(1000)
            angles.append(round(state(page)['ball']['angle'], 1))
            if i == 7: page.screenshot(path=f'{SHOTS}/play.png')
        s = state(page)
        r = s['run']
        check('on-beat taps score', r['perfect'] + r['good'] >= 8 and r['miss'] <= 2 and r['score'] > 0, f"{r}")
        check('path winds (heading keeps changing)', len(set(angles)) >= 5, f'{angles}')
        check('pickups collected by collision and singer changes', s['taken'] >= 2, f"{s['taken']} collected")
        dist = page.evaluate("() => { const s = abr(); const p = s.points[s.segment]; return Math.hypot(s.ball.x - p.x, s.ball.y - p.y); }")
        check('ball follows the path', dist < 600, f'{dist:.0f}px from last corner')

        page.locator('#pauseBtn').tap()
        t0 = state(page)['time']; page.wait_for_timeout(1500); t1 = state(page)['time']
        check('pause freezes the song clock', state(page)['state'] == 'paused' and abs(t1 - t0) < 0.05, f'{t0:.2f} -> {t1:.2f}')
        page.locator('#resumeBtn').tap()
        page.wait_for_function("() => abr().state === 'playing'", timeout=10000)
        page.wait_for_timeout(1000)
        check('resume continues from the same place', 0.3 < state(page)['time'] - t1 < 2.5)

        page.evaluate('() => { window.tapping = false; }')
        page.wait_for_timeout(3500)
        check('misses count but never force a game over', state(page)['state'] == 'playing' and state(page)['run']['miss'] > 0)
        page.screenshot(path=f'{SHOTS}/misses-continue.png')
        title = state(page)['title']
        page.locator('#pauseBtn').tap()
        page.locator('#restartBtn').tap()
        page.wait_for_function("() => abr().state === 'playing'", timeout=90000)
        s = state(page)
        check('restart replays the same song from zero', s['title'] == title and s['run']['score'] == 0 and s['time'] < 2)
        page.locator('#nextBtn').tap()
        page.wait_for_function('t => abr().title !== t && abr().state === "playing"', arg=title, timeout=90000)
        check('next button changes track', True, state(page)['title'])
        page.locator('#pauseBtn').tap()
        page.locator('#paused [data-menu]').tap()
        check('menu button returns to menu', page.locator('#menu').is_visible())
        page.locator('#scoresBtn').tap()
        check('high score saved', page.locator('#scoreList li').count() >= 1)
        page.locator('#scores [data-close]').tap()

        if not LIVE:
            # shorter built-in songs, so the end of a track is reachable
            core = open(f'{ROOT}/core.js').read()
            short = core.replace('const bars = Math.max(32,', 'const bars = Math.min(4,')
            assert short != core
            context.route(url + 'core.js', lambda route: route.fulfill(body=short, content_type='text/javascript'))
            page.reload(); page.wait_for_function('() => window.abr')
            page.locator('#startBtn').tap()
            page.wait_for_function("() => abr().state === 'playing'", timeout=60000)
            page.evaluate(TAPPER)
            page.wait_for_function("() => abr().state === 'over'", timeout=40000)
            title = state(page)['title']
            check('track ends on results screen', 'clear' in page.locator('#resultTitle').inner_text().lower())
            page.screenshot(path=f'{SHOTS}/results.png')
            page.wait_for_function('t => abr().state === "playing" && abr().title !== t', arg=title, timeout=30000)
            check('next track starts automatically', True, state(page)['title'])

            # converted-song path (test audio, not a real conversion) and a broken track
            def manifest(voices):
                return lambda route: route.fulfill(json={'songs': [{'id': 't', 'status': 'converted', 'title': 'Converted test', 'artist': 'x', 'license': 'test', 'voices': voices}]})
            context.route(url + 'test.wav', lambda route: route.fulfill(body=clicks(), content_type='audio/wav'))
            for name, voices, kind in [('prepared converted mixes play with detected beats', [{'name': 'A', 'url': 'test.wav'}, {'name': 'B', 'url': 'test.wav'}], 'converted'),
                                       ('unloadable track falls back, clearly labelled', [{'name': 'A', 'url': 'gone.mp3'}], 'synth')]:
                context.unroute(url + 'assets/songs/manifest.json')
                context.route(url + 'assets/songs/manifest.json', manifest(voices))
                page.reload(); page.wait_for_function('() => window.abr'); page.wait_for_timeout(500)
                page.evaluate('() => { Math.random = (r => () => r() * 0.39)(Math.random); }')  # force the converted branch
                page.locator('#startBtn').tap()
                page.wait_for_function("() => abr().state === 'playing'", timeout=60000)
                label = page.locator('#hudVoice').inner_text()
                check(name, state(page)['kind'] == kind and ('AI-converted' in label) == (kind == 'converted'), label)
            gaps = page.evaluate('() => abr().notes.slice(1, 6).map((n, i) => +(n.t - abr().notes[i].t).toFixed(2))')
            check('beat spacing is regular', all(0.4 < g < 1.4 for g in gaps), f'{gaps}')
            context.unroute(url + 'assets/songs/manifest.json')

            # character service down, Arabic, watch mode, small phone
            mode['anilist'] = 'down'
            page.set_viewport_size({'width': 320, 'height': 568})
            page.evaluate('() => localStorage.clear()')
            page.reload(); page.wait_for_function('() => window.abr')
            check('character service down: still five portraits', portraits_ok(page) == 5)
            page.locator('#settingsBtn').tap()
            page.locator('#setLang').select_option('ar')
            page.locator('#setWatch').tap()
            page.locator('#settings [data-close]').tap()
            check('Arabic layout is right-to-left', page.evaluate('() => document.documentElement.dir') == 'rtl')
            page.screenshot(path=f'{SHOTS}/menu-ar-small.png')
            page.locator('#startBtn').tap()
            page.wait_for_function("() => abr().state === 'playing' && abr().time > 5", timeout=60000)
            check('watch mode plays without tapping or losing', state(page)['run']['miss'] == 0)
            page.screenshot(path=f'{SHOTS}/watch-small.png')

        # Five converted voice mixes should be saved on-device after one selection.
        if page.locator('#paused').is_visible():
            page.locator('#paused [data-menu]').tap()
        elif page.locator('#hud').is_visible():
            page.locator('#pauseBtn').tap()
            page.locator('#paused [data-menu]').tap()
        voice_files = [
            {'name': f'anime_ball_run_voice_{i}.wav', 'mimeType': 'audio/wav', 'buffer': clicks(seconds=12)}
            for i in range(1, 6)
        ]
        page.locator('#convertedFiles').set_input_files(voice_files)
        page.wait_for_function("() => document.querySelector('#trackStatus').textContent.includes('حفظها بهذا الجهاز')", timeout=60000)
        page.reload(); page.wait_for_function('() => window.abr')
        page.locator('#startBtn').tap()
        page.wait_for_function("() => abr().state === 'playing'", timeout=90000)
        check('five converted voices restore from device cache without re-upload', state(page)['kind'] == 'converted', state(page)['kind'])
        page.screenshot(path=f'{SHOTS}/cached-voices.png')

        expected = ('Failed to load resource',)
        bad = [e for e in errors if not e.startswith(expected)]
        check('no JavaScript errors', not bad, '; '.join(bad[:5]))
        own = [f for f in failed if url in f and 'gone.mp3' not in f]
        check('no broken requests for our own files', not own, '; '.join(own[:5]))
        if LIVE:
            print('external requests that failed:', len(failed))
            for f in sorted(set(failed))[:60]: print('  ', f)
        browser.close()
    print(f'{check.failed} failed')
    sys.exit(1 if check.failed else 0)

run()
