#!/usr/bin/env python3
"""The Stanford HCI seminar (CS547, People, Computers, and Design), every talk from 1990 to now,
from its own public site, into a cache in git: seminar/<year>.yml, one entry per talk, with the
speaker, affiliation, title, abstract, bio and video the site gives. Each speaker's photo goes to
$SEMINAR_MEDIA/photos/<date>.jpg (~/GroundUp/cs547-media), out of git, for the server's data volume.

  python3 characters/terry-winograd/media/seminar-fetch.py           fetch what isn't cached yet
  python3 characters/terry-winograd/media/seminar-fetch.py --again   fetch every talk again

The list of talks is https://hci.stanford.edu/seminar/years.php; each talk's page,
speaker.php?date=YYYY-MM-DD, carries its data as JSON ($scope.speakerInfo), and
speaker-image.php?date=YYYY-MM-DD&i=0 its photo. Four requests at a time, each pausing between them.
"""
import html
import json
import os
import re
import sys
import time
import urllib.request

import yaml

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, "seminar")
MEDIA = os.environ.get("SEMINAR_MEDIA", os.path.expanduser("~/GroundUp/cs547-media"))
SITE = "https://hci.stanford.edu/seminar/"
UA = {"User-Agent": "Mozilla/5.0 (seminar archive; one request a second)"}

def get(url, binary=False):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=60) as r:
        data = r.read()
        return (data, r.headers.get("Content-Type", "")) if binary else data.decode("utf-8", "replace")

def listing():
    s = get(SITE + "years.php")
    talks = []
    for m in re.finditer(r"<p class='talk'><span class='date'>(.*?)</span><br/>(.*?)</p>", s, re.S):
        rest = m.group(2)
        d = re.search(r"speaker\.php\?date=([0-9-]+)", rest)
        if d:
            talks.append(d.group(1))
    return talks

def talk(date):
    s = get(SITE + "speaker.php?date=" + date)
    m = re.search(r"\$scope\.speakerInfo = (\{.*?\});\s*\n", s, re.S)
    info = json.loads(m.group(1)) if m else {}
    keep = {k: info.get(k) for k in ("speaker", "affiliation", "title", "abstract", "bio", "video_id", "speaker_url", "co_sponsor", "special_location")}
    keep = {k: (html.unescape(v).strip() if isinstance(v, str) else v) for k, v in keep.items() if v not in (None, "")}
    keep["date"] = date
    keep["page"] = SITE + "speaker.php?date=" + date
    return keep

def photo(date):
    path = os.path.join(MEDIA, "photos", date + ".jpg")
    if os.path.exists(path):
        return True
    try:
        data, kind = get(SITE + f"speaker-image.php?date={date}&i=0", binary=True)
    except Exception:
        return False
    if not kind.startswith("image/") or len(data) < 500:
        return False
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, "wb").write(data)
    return True

def main():
    again = "--again" in sys.argv
    os.makedirs(CACHE, exist_ok=True)
    years = {}
    for f in os.listdir(CACHE):
        if f.endswith(".yml"):
            years[f[:-4]] = {t["date"]: t for t in (yaml.safe_load(open(os.path.join(CACHE, f))) or {}).get("talks", [])}
    dates = listing()
    print(f"{len(dates)} talks listed")
    from concurrent.futures import ThreadPoolExecutor
    todo = [d for d in dates if again or d not in years.get(d[:4], {})]
    def one(date):
        t = talk(date)
        t["photo"] = photo(date)
        time.sleep(0.5)
        return t
    n = 0
    # Four at a time, each pausing between its requests: polite to the site, done in minutes.
    with ThreadPoolExecutor(4) as pool:
        for date, t in zip(todo, pool.map(lambda d: _safe(one, d), todo)):
            if t is None:
                continue
            years.setdefault(date[:4], {})[date] = t
            n += 1
            if n % 50 == 0:
                print(f"{n} fetched ({date})", flush=True)
                save(years)
    save(years)
    print(f"{n} fetched; {sum(len(v) for v in years.values())} talks cached in {CACHE}")

def _safe(f, d):
    try:
        return f(d)
    except Exception as e:
        print(f"{d}: {e}", flush=True)
        return None

def save(years):
    for y, talks in years.items():
        with open(os.path.join(CACHE, y + ".yml"), "w") as fh:
            fh.write(f"# The Stanford HCI seminar (CS547), {y}: from {SITE}, by seminar-fetch.py. Regenerate, don't hand-edit.\n")
            yaml.safe_dump({"year": int(y), "talks": sorted(talks.values(), key=lambda t: t["date"])}, fh, sort_keys=False, allow_unicode=True, width=110)

if __name__ == "__main__":
    main()
