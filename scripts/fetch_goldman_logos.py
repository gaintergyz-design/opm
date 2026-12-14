#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Goldman 防禦型選股卡（27 檔）logo：抓原始源 → 正規化成 88×88 圓形 badge。

抓源（依序）：
  1. financialmodelingprep.com/image-stock/<TK>.png
  2. companiesmarketcap.com/img/company-logos/128/<TK>.png
  3. logos.stockanalysis.com/<tk>-card-640.png
  4. logos.stockanalysis.com/<tk>-card-dark-640.png
規範化直接用 normalize_space_badges.py 的 make_badge（2026-12-08 阿澤欽定規則：
有底色鋪滿品牌色圓／無底色放到最大、白底配深 logo 深底配白 logo）。

輸出：assets/goldman-defensive/raw/<TK>.png、assets/goldman-defensive/badges/<TK>.png
用法：python3 scripts/fetch_goldman_logos.py [--refresh]
"""
import io
import os
import sys
import json
import subprocess
import argparse
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(BASE, 'scripts'))
import normalize_space_badges as nrm  # noqa: E402

ROOT = os.path.join(BASE, 'assets', 'goldman-defensive')
RAW = os.path.join(ROOT, 'raw')
OUT = os.path.join(ROOT, 'badges')
DATA = os.path.join(BASE, 'data', 'goldman-defensive-20261214.json')

UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'

SRC = [
    'https://financialmodelingprep.com/image-stock/{}.png',
    'https://companiesmarketcap.com/img/company-logos/128/{}.png',
    'https://logos.stockanalysis.com/{}-card-640.png',
    'https://logos.stockanalysis.com/{}-card-dark-640.png',
]


def tickers():
    d = json.load(open(DATA, encoding='utf-8'))
    out = []
    for col in d['columns']:
        out += [s['tk'] for s in col]
    return out


def grab(tk):
    dst = os.path.join(RAW, tk.replace('.', '-') + '.png')
    if os.path.exists(dst):
        return tk, 'cached'
    for u in SRC:
        url = u.format(tk.lower() if 'stockanalysis' in u else tk)
        r = subprocess.run(['curl', '-s', '--max-time', '15', '-H', f'User-Agent: {UA}', url],
                           capture_output=True)
        if not r.stdout or len(r.stdout) < 400:
            continue
        try:
            im = Image.open(io.BytesIO(r.stdout)).convert('RGBA')
        except Exception:
            continue
        if im.size[0] < 32:
            continue
        bb = im.getchannel('A').getbbox()
        if not bb:
            continue
        im.save(dst)
        return tk, f'ok {im.size[0]}x{im.size[1]}'
    return tk, 'FAIL'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--refresh', action='store_true')
    args = ap.parse_args()
    os.makedirs(RAW, exist_ok=True)
    os.makedirs(OUT, exist_ok=True)
    if args.refresh:
        for f in os.listdir(RAW):
            os.remove(os.path.join(RAW, f))

    tks = tickers()
    with ThreadPoolExecutor(max_workers=6) as ex:
        for tk, msg in ex.map(grab, tks):
            print(f'  {tk:5s} {msg}')

    # 規範化
    nrm.RAW, nrm.OUT = RAW, OUT
    ok, miss = [], []
    for tk in tks:
        b = nrm.make_badge(tk)
        if b is None:
            miss.append(tk)
        else:
            b.save(os.path.join(OUT, tk.replace('.', '-') + '.png'))
            ok.append(tk)
    print(f'badges {len(ok)} OK / missing {miss}')
    # 記錄長寬比，供寬 wordmark 判斷
    ratios = {}
    for tk in ok:
        im = Image.open(os.path.join(RAW, tk.replace('.', '-') + '.png')).convert('RGBA')
        bb = im.getchannel('A').getbbox()
        if bb:
            w, h = bb[2] - bb[0], bb[3] - bb[1]
            ratios[tk] = round(w / h, 2)
    print('aspect:', json.dumps(dict(sorted(ratios.items(), key=lambda kv: -kv[1]))))


if __name__ == '__main__':
    main()
