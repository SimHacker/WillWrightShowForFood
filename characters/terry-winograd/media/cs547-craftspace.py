#!/usr/bin/env python3
"""CS547 as a CraftSpace: Terry Winograd's Stanford seminar, every talk in cs547-archive.yml, laid
out on a plane you pan and zoom, with magnets by year, speaker, organization and topic.

Writes catalogs/cs547/CS547.yml (the collection, in media-pack.mjs's form) and a title card for
each talk, small for the space and large for its page, into $CS547_MEDIA (~/GroundUp/cs547-media):
the talks have no pictures of their own yet, so each card is its speaker, title, year and place,
colored by year. Then:

  python3 characters/terry-winograd/media/cs547-craftspace.py
  node packages/craftspace/scripts/media-pack.mjs catalogs/cs547/CS547.yml ~/GroundUp/cs547-media/small ~/GroundUp/cs547-media/web
  bash packages/craftspace/scripts/craftspace-packs-upload.sh

Topics come from the titles, by the words in TOPICS below: a first pass, to be curated (by Denise
Caruso, we hope; characters/denise-caruso/invitation.md). A talk can have several topics.
"""
import colorsys
import os
import re
import subprocess
import sys

import yaml

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "../../.."))
MEDIA = os.environ.get("CS547_MEDIA", os.path.expanduser("~/GroundUp/cs547-media"))
OUT = os.path.join(REPO, "catalogs/cs547/CS547.yml")

# Topic: words in a title that put a talk in it (lower case, matched as word starts).
TOPICS = {
    "pen-computing": ["pen", "unistroke", "handwrit", "sketch", "ink"],
    "virtual-reality": ["virtual reality", "vr ", "immersive", "3d", "6 degree", "head-mounted"],
    "agents": ["agent", "assistant", "avatar"],
    "web": ["web", "www", "internet", "online", "browser", "surfing", "net "],
    "multimedia": ["multimedia", "media", "video", "audio", "film", "sound"],
    "visualization": ["visualiz", "information design", "focus plus context", "magic lens", "elastic presentation"],
    "games": ["game", "play", "toy", "entertainment", "simulation"],
    "design": ["design"],
    "usability": ["usab", "bloopers", "evaluation", "test as you build", "human performance"],
    "speech": ["speech", "spoken", "voice", "natural language", "conversation"],
    "collaboration": ["collaborat", "cooperative", "cscw", "group", "telecollab", "awareness", "shared", "meeting"],
    "communities": ["communit", "social", "mud", "habitat", "cyberspace", "friendster", "network"],
    "mobile": ["mobile", "palm", "handheld", "wearable", "magic cap", "pda", "phone"],
    "ubiquitous-computing": ["ubiquitous", "ubicomp", "pervasive", "context-aware", "roomware", "sensor", "beyond the desktop", "post-desktop"],
    "education": ["education", "learning", "teaching", "student", "classroom", "school"],
    "accessibility": ["disab", "access", "universal"],
    "haptics": ["haptic", "force feedback", "touch"],
    "digital-libraries": ["librar", "document", "archive", "retrieval", "search", "digital michelangelo"],
    "art-and-music": ["art", "music", "theatre", "theater", "performance", "animation", "pixar"],
    "robots": ["robot"],
    "history-and-society": ["history", "counterculture", "whole earth", "democracy", "voting", "social impact", "edison", "retrospective", "future"],
    "psychology": ["psycholog", "persuasive", "arousal", "trust", "emotion", "cognit", "perceptual", "mind"],
}

def slug(s):
    return re.sub(r"-+", "-", re.sub(r"[^a-z0-9]+", "-", s.lower())).strip("-")

def topics_of(title):
    t = " " + title.lower() + " "
    found = [k for k, words in TOPICS.items() if any(re.search(r"(?<![a-z])" + re.escape(w), t) for w in words)]
    return found or ["hci"]

def speakers_of(s):
    # "A, B, C" and "A and B" both list several people.
    parts = re.split(r",\s*|\s+and\s+|\s*&\s*", s)
    return [p.strip() for p in parts if p.strip()]

def color(year):
    # A hue per year, 1992 red round to 2005 violet, dark enough for white text.
    h = ((year - 1992) / 14.0) * 0.8
    r, g, b = colorsys.hls_to_rgb(h, 0.28, 0.55)
    return "#%02x%02x%02x" % (int(r * 255), int(g * 255), int(b * 255))

def card(path, w, talk, year):
    if os.path.exists(path):
        return
    s = w / 640.0
    px = lambda n: str(int(n * s))
    title = talk["title"].replace("%", "%%")
    speaker = talk["speaker"].replace("%", "%%")
    org = (talk.get("org") or "").replace("%", "%%")
    cmd = [
        "magick", "-size", f"{w}x{int(w * 0.75)}", f"xc:{color(year)}",
        "(", "-size", f"{px(600)}x{px(60)}", "-background", "none", "-fill", "#ffffffb0", "-font", "Helvetica-Bold", "-gravity", "west", f"caption:{talk['date']}  ·  CS547", ")", "-geometry", f"+{px(20)}+{px(14)}", "-composite",
        "(", "-size", f"{px(600)}x{px(110)}", "-background", "none", "-fill", "white", "-font", "Helvetica-Bold", "-gravity", "northwest", f"caption:{speaker}", ")", "-geometry", f"+{px(20)}+{px(78)}", "-composite",
        "(", "-size", f"{px(600)}x{px(200)}", "-background", "none", "-fill", "#f4f0e0", "-font", "Helvetica", "-gravity", "northwest", f"caption:{title}", ")", "-geometry", f"+{px(20)}+{px(196)}", "-composite",
        "(", "-size", f"{px(600)}x{px(50)}", "-background", "none", "-fill", "#ffffffa0", "-font", "Helvetica-Oblique", "-gravity", "west", f"caption:{org}", ")", "-geometry", f"+{px(20)}+{px(412)}", "-composite",
        "-quality", "88", path,
    ]
    subprocess.run(cmd, check=True)

def main():
    archive = yaml.safe_load(open(os.path.join(HERE, "cs547-archive.yml")))
    talks = archive["talks"]
    os.makedirs(os.path.join(MEDIA, "small"), exist_ok=True)
    os.makedirs(os.path.join(MEDIA, "web"), exist_ok=True)
    items, seen = [], set()
    for t in talks:
        year = int(t["date"][:4])
        base = slug(f"{t['date']}-{t['speaker']}")[:70]
        iid, n = base, 2
        while iid in seen:
            iid, n = f"{base}-{n}", n + 1
        seen.add(iid)
        f = iid + ".jpg"
        card(os.path.join(MEDIA, "small", f), 480, t, year)
        card(os.path.join(MEDIA, "web", f), 960, t, year)
        online = []
        if t.get("searchworks_url"):
            online.append("scanned")
        if t.get("youtube"):
            online.append("youtube")
        where = "; ".join(x for x in [t.get("cs547_session"), t.get("boxes"), "/".join(t.get("formats") or [])] if x)
        links = " ".join(x for x in [t.get("searchworks_url"), (t.get("youtube") if isinstance(t.get("youtube"), str) else None)] if x)
        item = {
            "id": iid,
            "file": f,
            "title": f"{t['speaker']}: {t['title']}",
            "label": t["title"],
            "year": year,
            "decade": f"{year // 10 * 10}s",
            "speaker": speakers_of(t["speaker"]),
            "org": t.get("org") or None,
            "topic": topics_of(t["title"]),
            "online": online or ["tape-only"],
            "caption": f"{t['speaker']}, {t.get('org') or ''}, at Terry Winograd's CS547 seminar, Stanford, {t['date']}. {where}."
                       + (f" Online: {links}" if links else " On tape at Stanford Special Collections (SC1217)."),
            "date": t["date"],
        }
        if t.get("wwsff_character"):
            item["person"] = t["wwsff_character"]
        items.append({k: v for k, v in item.items() if v is not None})
    spec = {
        "id": "cs547",
        "room": "/machine/applications/craftspace-cs547/",
        "title": "CS547: Terry Winograd's Stanford seminar on people, computers and design, 1992-2005",
        "facets": {
            "year": {}, "decade": {}, "speaker": {}, "org": {}, "topic": {"suggested": sorted(TOPICS)},
            "online": {"values": ["scanned", "youtube", "tape-only"]}, "person": {},
        },
        "items": items,
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w") as fh:
        fh.write("# CS547 as a CraftSpace (GENERATED by characters/terry-winograd/media/cs547-craftspace.py from\n"
                 "# cs547-archive.yml; edit those, not this). Topics are a first pass from the titles, to be curated.\n")
        yaml.safe_dump(spec, fh, sort_keys=False, allow_unicode=True, width=110)
    print(f"{len(items)} talks into {OUT}, cards in {MEDIA}")

if __name__ == "__main__":
    sys.exit(main())
