#!/usr/bin/env python3
"""iPhone-Screenshots mit Chrome + Playwright.
Nutzung: python3 scripts/shot.py <url> <ausgabe.png> [--w 390 --h 844] [--tap "Text"]... [--wait ms] [--type "text"] [--full]
Beispiel: python3 scripts/shot.py "http://localhost:4301/abseitsfalle/?dev=tictactoe&n=2" /tmp/t1.png --wait 3500 --tap "Ich bin Lena"
Mehrere --tap/--type/--wait werden der Reihe nach ausgeführt. --shot pfad.png macht Zwischen-Screenshots.
"""
import sys, argparse
from playwright.sync_api import sync_playwright

ap = argparse.ArgumentParser()
ap.add_argument('url'); ap.add_argument('out')
ap.add_argument('--w', type=int, default=390); ap.add_argument('--h', type=int, default=844)
ap.add_argument('--full', action='store_true')
args, rest = ap.parse_known_args()
steps = []
i = 0
while i < len(rest):
    steps.append((rest[i].lstrip('-'), rest[i + 1])); i += 2

with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--autoplay-policy=no-user-gesture-required','--disable-background-networking','--disable-sync','--no-first-run','--disable-component-update','--disable-default-apps'])
    ctx = b.new_context(viewport={'width': args.w, 'height': args.h}, device_scale_factor=2, is_mobile=True, has_touch=True, locale='de-DE')
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append('console.' + m.type + ': ' + m.text) if m.type == 'error' else None)
    pg.goto(args.url, wait_until='networkidle')
    pg.wait_for_timeout(600)
    for kind, val in steps:
        if kind == 'wait': pg.wait_for_timeout(int(val))
        elif kind == 'tap': pg.get_by_text(val, exact=False).first.click(); pg.wait_for_timeout(450)
        elif kind == 'sel': pg.locator(val).first.click(); pg.wait_for_timeout(450)
        elif kind == 'type': pg.keyboard.type(val, delay=30); pg.wait_for_timeout(400)
        elif kind == 'key': pg.keyboard.press(val); pg.wait_for_timeout(300)
        elif kind == 'shot': pg.screenshot(path=val)
        elif kind == 'eval': print(pg.evaluate(val))
    pg.screenshot(path=args.out, full_page=args.full)
    for e in errs: print('FEHLER:', e)
    b.close()
print('ok', args.out)
