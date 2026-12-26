#!/usr/bin/env python3
"""Propose figure boxes on a scanned manual page: ink that is not body text, near a caption.

    figbox.py PAGE.png OUT-PREFIX
"""
import subprocess, sys, csv, io, json, re
import cv2, numpy as np

png, out = sys.argv[1], sys.argv[2]
img = cv2.imread(png)
g = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
H, W = g.shape
tsv = subprocess.run(['tesseract', png, '-', '--psm', '3', 'tsv'], capture_output=True, text=True).stdout
rows = list(csv.DictReader(io.StringIO(tsv), delimiter='\t', quoting=csv.QUOTE_NONE))
words = [r for r in rows if r['level'] == '5' and r['text'].strip()]

# body text: lines of several confident words; their boxes are blanked out
lines = {}
for r in words:
    lines.setdefault((r['block_num'], r['par_num'], r['line_num']), []).append(r)
ink = (g < 200).astype(np.uint8)
ink[: int(H * 0.07)] = 0          # running header
ink[int(H * 0.93):] = 0           # page number and footer
captions = []
for ws in lines.values():
    conf = [float(w['conf']) for w in ws]
    text = ' '.join(w['text'] for w in ws)
    x0 = min(int(w['left']) for w in ws); y0 = min(int(w['top']) for w in ws)
    x1 = max(int(w['left']) + int(w['width']) for w in ws); y1 = max(int(w['top']) + int(w['height']) for w in ws)
    m = re.match(r'Figure\s+(\d+)', text)
    if m:
        captions.append({'figure': int(m.group(1)), 'y': y0, 'x': x0})
    if len(ws) >= 4 and np.mean(conf) > 80:
        ink[y0 - 3:y1 + 3, x0 - 3:x1 + 3] = 0
    if x1 < W * 0.3:                  # the margin column: captions, notes
        ink[y0 - 3:y1 + 3, x0 - 3:x1 + 3] = 0

blob = cv2.dilate(ink, np.ones((25, 25), np.uint8))
n, lab, stats, _ = cv2.connectedComponentsWithStats(blob)
boxes = []
for i in range(1, n):
    x, y, w, h, a = stats[i]
    if w * h < (W * H) * 0.01 or w < W * 0.1 or h < H * 0.04:
        continue
    sub = ink[y:y + h, x:x + w]
    ys, xs = np.nonzero(sub)
    boxes.append([int(x + xs.min()), int(y + ys.min()), int(x + xs.max()), int(y + ys.max())])
for b in boxes:
    near = min(captions, key=lambda c: abs(c['y'] - b[1]), default=None)
    b.append(near['figure'] if near and abs(near['y'] - b[1]) < H * 0.15 else None)
json.dump({'page': png, 'size': [W, H], 'captions': captions,
           'figures': [{'figure': b[4], 'box': b[:4]} for b in boxes]}, open(out + '.json', 'w'), indent=1)
ov = img.copy()
for b in boxes:
    cv2.rectangle(ov, (b[0], b[1]), (b[2], b[3]), (0, 0, 255), 4)
    cv2.putText(ov, f'Figure {b[4]}', (b[0], b[1] - 8), cv2.FONT_HERSHEY_SIMPLEX, 1.0, (0, 0, 255), 2)
    cv2.imwrite(f'{out}-fig{b[4]}.png', img[b[1]:b[3] + 1, b[0]:b[2] + 1])
cv2.imwrite(out + '-overlay.png', cv2.resize(ov, (W // 2, H // 2)))
print(json.dumps({'captions': captions, 'figures': boxes}))
