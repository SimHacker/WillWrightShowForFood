#!/usr/bin/env python3
"""SeminarSpace: Stanford's HCI seminar (CS547, People, Computers, and Design), every talk from 1990
to now, as a CraftSpace, like CatSpace with seminars, ideas and people instead of cats.

It merges three sources, by date, into catalogs/seminarspace/SEMINARSPACE.yml (generated; the
sources are what to edit):

  seminar/<year>.yml     the seminar's own site: speaker, affiliation, title, abstract, bio, video
                         (seminar-fetch.py)
  cs547-archive.yml      Terry Winograd's tapes at Stanford Special Collections (SC1217): box,
                         format, session, and the scans and YouTube copies known
  seminar/sdr/<druid>.yml  the Stanford Digital Repository's record of each scanned tape: its player,
                         its file, its thumbnail, its rights (fetched here, cached in git)

Each talk's picture is the speaker's photo from the seminar site, or the scan's thumbnail, or else
a title card. The pictures stay out of git in $SEMINAR_MEDIA (~/GroundUp/cs547-media):

  photos/<date>.jpg      speakers' photos (seminar-fetch.py)
  sdr/<druid>.jpg        scans' thumbnails (here)
  small/, web/           what the pack is made from: 480 and 1200 pixels (here)

Then:
  node packages/craftspace/scripts/media-pack.mjs catalogs/seminarspace/SEMINARSPACE.yml ~/GroundUp/cs547-media/small ~/GroundUp/cs547-media/web
  bash packages/craftspace/scripts/craftspace-packs-upload.sh

A talk's page plays its video where there is one: the seminar's YouTube recording, or Stanford's
player for a scanned tape. Topics are a first pass from the titles and abstracts, by the words in
TOPICS, to be curated (by Denise Caruso, we hope: characters/denise-caruso/invitation.md).
"""
import colorsys
import json
import os
import re
import subprocess
import time
import urllib.request

import yaml

HERE = os.path.dirname(os.path.abspath(__file__))
# Proofread transcripts by date (seminar/transcripts.yml), linked on each talk's page beside its video.
TRANSCRIPTS = yaml.safe_load(open(os.path.join(HERE, "seminar", "transcripts.yml"))) or {}
REPO = os.path.abspath(os.path.join(HERE, "../../.."))
SEM = os.path.join(HERE, "seminar")
SDR = os.path.join(SEM, "sdr")
MEDIA = os.environ.get("SEMINAR_MEDIA", os.path.expanduser("~/GroundUp/cs547-media"))
OUT = os.path.join(REPO, "catalogs/seminarspace/SEMINARSPACE.yml")
UA = {"User-Agent": "Mozilla/5.0 (seminar archive)"}

# Topic: words in a title or abstract that put a talk in it (matched as word starts).
TOPICS = {
    "ai": ["artificial intelligence", "machine learning", "neural", "llm", "language model", "generative", " ai "],
    "agents": ["agent", "assistant", "avatar", "chatbot"],
    "pen-computing": ["pen-based", "pen computing", "unistroke", "handwrit", "sketch", "stylus"],
    "virtual-reality": ["virtual reality", "augmented reality", "mixed reality", "immersive", "3d ", "head-mounted"],
    "web": ["world wide web", "www", "internet", "browser", "web "],
    "multimedia": ["multimedia", "video", "audio", "film", "sound"],
    "visualization": ["visualiz", "information design", "focus plus context", "magic lens"],
    "games": ["game", "play ", "playful", "toy", "simulation"],
    "design": ["design"],
    "usability": ["usab", "user study", "evaluation", "user experience"],
    "speech-and-language": ["speech", "spoken", "voice", "natural language", "conversation"],
    "collaboration": ["collaborat", "cooperative", "cscw", "telecollab", "awareness", "meeting"],
    "social-computing": ["communit", "social", "mud", "habitat", "cyberspace", "friendster", "crowd", "online communit"],
    "mobile": ["mobile", "palm pilot", "handheld", "wearable", "magic cap", "pda", "phone", "smartphone"],
    "ubiquitous-computing": ["ubiquitous", "ubicomp", "pervasive", "context-aware", "roomware", "sensor", "post-desktop", "internet of things"],
    "education": ["education", "learning", "teaching", "student", "classroom", "school"],
    "accessibility": ["disab", "accessib", "blind", "deaf"],
    "haptics": ["haptic", "force feedback", "tactile"],
    "information": ["librar", "archive", "retrieval", "search", "document"],
    "art-and-music": ["art ", "artist", "music", "theatre", "theater", "performance", "animation"],
    "robots": ["robot"],
    "health": ["health", "medical", "clinical", "patient", "wellbeing", "mental"],
    "society": ["history", "counterculture", "democracy", "voting", "privacy", "ethic", "policy", "justice", "election"],
    "psychology": ["psycholog", "persuasive", "emotion", "cognit", "perception", "perceptual", "behavior"],
    "programming": ["programming", "programmer", "software", "code", "developer", "end-user"],
    "fabrication": ["fabrication", "3d print", "maker", "physical computing"],
}

def slug(s):
    return re.sub(r"-+", "-", re.sub(r"[^a-z0-9]+", "-", s.lower())).strip("-")

def topics_of(text):
    t = " " + text.lower() + " "
    return [k for k, words in TOPICS.items() if any(re.search(r"(?<![a-z])" + re.escape(w.strip()) + (r"(?![a-z])" if w.endswith(" ") else ""), t) for w in words)] or ["hci"]

def people(s):
    parts = re.split(r",\s*|\s+and\s+|\s*&\s*", s or "")
    return [p.strip() for p in parts if p.strip() and len(p.strip()) > 2]

def youtube(v):
    """The seminar's video_id, as an embed URL and a watch URL, or None."""
    if not v:
        return None
    m = re.search(r"(?:embed/|v=|youtu\.be/|^)([A-Za-z0-9_-]{11})(?:[?&#]|$)", v)
    if m:
        return f"https://www.youtube-nocookie.com/embed/{m.group(1)}", f"https://www.youtube.com/watch?v={m.group(1)}"
    if v.startswith("http"):
        return v, v
    return None

def get(url, binary=False):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=120) as r:
        d = r.read()
        return d if binary else d.decode("utf-8", "replace")

def sdr(druid):
    """The repository's record of a scanned tape, cached in git as seminar/sdr/<druid>.yml."""
    path = os.path.join(SDR, druid + ".yml")
    if os.path.exists(path):
        return yaml.safe_load(open(path))
    d = json.loads(get(f"https://purl.stanford.edu/{druid}.json"))
    files = [f for c in d.get("structural", {}).get("contains", []) for f in c.get("structural", {}).get("contains", [])]
    video = next((f for f in files if (f.get("hasMimeType") or "").startswith("video/")), None)
    thumb = next((f for f in files if (f.get("hasMimeType") or "").startswith("image/")), None)
    rec = {
        "druid": druid,
        "title": " ".join(v.get("value", "") for v in d["description"]["title"] if v.get("value")),
        "purl": f"https://purl.stanford.edu/{druid}",
        "embed": f"https://embed.stanford.edu/iframe?url=https%3A%2F%2Fpurl.stanford.edu%2F{druid}",
        "view": d.get("access", {}).get("view"),
        "download": d.get("access", {}).get("download"),
        "rights": d.get("access", {}).get("useAndReproductionStatement"),
        "video": {"file": video["filename"], "size": video.get("size"), "url": f"https://stacks.stanford.edu/file/{druid}/{video['filename']}"} if video else None,
        "thumbnail": (f"https://stacks.stanford.edu/image/iiif/{druid}%2F{os.path.splitext(thumb['filename'])[0]}/full/!1200,1200/0/default.jpg" if thumb else None),
    }
    os.makedirs(SDR, exist_ok=True)
    with open(path, "w") as fh:
        fh.write(f"# The Stanford Digital Repository's record of {druid}, from {rec['purl']}.json (seminarspace.py).\n")
        yaml.safe_dump(rec, fh, sort_keys=False, allow_unicode=True, width=110)
    time.sleep(1)
    return rec

def color(year):
    h = ((year - 1990) / 37.0) * 0.85
    r, g, b = colorsys.hls_to_rgb(h, 0.28, 0.55)
    return "#%02x%02x%02x" % (int(r * 255), int(g * 255), int(b * 255))

def card(path, w, date, speaker, title, org):
    if os.path.exists(path):
        return
    s = w / 640.0
    px = lambda n: str(int(n * s))
    esc = lambda t: (t or "").replace("%", "%%")
    def text(fill, font, body, y, pt):
        if not (body or "").strip():
            return []
        return ["(", "-size", f"{px(592)}x", "-background", "none", "-fill", fill, "-font", font,
                "-pointsize", px(pt), f"caption:{esc(body)}", ")", "-geometry", f"+{px(24)}+{px(y)}", "-composite"]
    cmd = (["magick", "-size", f"{w}x{int(w * 0.75)}", f"xc:{color(int(date[:4]))}", "-gravity", "northwest"]
           + text("#ffffffb0", "Helvetica-Bold", f"{date}  ·  Stanford HCI seminar", 18, 22)
           + text("white", "Helvetica-Bold", speaker, 58, 40 if len(speaker) < 30 else 28)
           + text("#f4f0e0", "Helvetica", title, 170, 30 if len(title) < 60 else 24)
           + text("#ffffffa0", "Helvetica-Oblique", org, 420, 20)
           + ["-quality", "88", path])
    subprocess.run(cmd, check=True)

def fit(src, dst, size):
    """A picture scaled to fit `size` on its longer side, as JPEG."""
    if not os.path.exists(dst):
        subprocess.run(["magick", src + "[0]", "-resize", f"{size}x{size}>", "-quality", "86", dst], check=True)

def main():
    for d in ("small", "web", "sdr"):
        os.makedirs(os.path.join(MEDIA, d), exist_ok=True)
    site = {}
    for f in sorted(os.listdir(SEM)):
        if f.endswith(".yml"):
            for t in (yaml.safe_load(open(os.path.join(SEM, f))) or {}).get("talks", []):
                site[t["date"]] = t
    tapes = {}
    for t in yaml.safe_load(open(os.path.join(HERE, "cs547-archive.yml")))["talks"]:
        tapes.setdefault(t["date"], []).append(t)
    dates = sorted(set(site) | set(tapes))
    items, seen = [], set()
    for date in dates:
        s = site.get(date, {})
        for i, tape in enumerate(tapes.get(date) or [None]):
            speaker = s.get("speaker") or (tape or {}).get("speaker") or "Unknown"
            title = s.get("title") or (tape or {}).get("title") or ""
            org = s.get("affiliation") or (tape or {}).get("org") or ""
            if tape and i > 0:  # a second tape on the same day: its own talk
                speaker, title, org = tape["speaker"], tape["title"], tape.get("org") or ""
            base = slug(f"{date}-{speaker}")[:70]
            iid, n = base, 2
            while iid in seen:
                iid, n = f"{base}-{n}", n + 1
            seen.add(iid)
            year = int(date[:4])
            item = {"id": iid, "title": f"{speaker}: {title}", "label": title, "date": date, "year": year,
                    "decade": f"{year // 10 * 10}s", "kind": "talk", "speaker": people(speaker)}
            if org:
                item["org"] = org
            item["topic"] = topics_of(title + " " + (s.get("abstract") or "")[:600])
            online, links = [], []
            yt = youtube(s.get("video_id")) or (youtube(tape.get("youtube")) if tape and isinstance(tape.get("youtube"), str) else None)
            rec = sdr(tape["searchworks"]) if tape and tape.get("searchworks") else None
            picture = None
            if yt:
                item["embed"], watch = yt
                links.append({"url": watch, "label": "YouTube"})
                online.append("youtube")
            if rec:
                online.append("scanned")
                item.setdefault("embed", rec["embed"])
                if rec.get("video"):
                    item["media_url"] = rec["video"]["url"]
                links.append({"url": rec["purl"], "label": "Stanford Digital Repository"})
                if rec.get("rights"):
                    item["rights"] = rec["rights"]
                if rec.get("thumbnail"):
                    picture = os.path.join(MEDIA, "sdr", rec["druid"] + ".jpg")
                    if not os.path.exists(picture):
                        open(picture, "wb").write(get(rec["thumbnail"], binary=True))
                        time.sleep(1)
            if tape:
                online.append("on-tape")
                item["tape"] = [x for x in [tape.get("cs547_session"), tape.get("boxes"), "/".join(tape.get("formats") or [])] if x]
                if tape.get("wwsff_character"):
                    item["person"] = tape["wwsff_character"]
            item["online"] = online or ["listed"]
            photo = os.path.join(MEDIA, "photos", date + ".jpg")
            if (not picture) and s.get("photo") and os.path.exists(photo) and i == 0:
                picture = photo
            # A photo and a title card have their own names, so a card made before the photo
            # arrived never stands in for it.
            if picture:
                f = iid + ".jpg"
                fit(picture, os.path.join(MEDIA, "small", f), 480)
                fit(picture, os.path.join(MEDIA, "web", f), 1200)
            else:
                f = iid + "-card.jpg"
                card(os.path.join(MEDIA, "small", f), 480, date, speaker, title, org)
                card(os.path.join(MEDIA, "web", f), 960, date, speaker, title, org)
            item["file"] = f
            item["caption"] = f"{speaker}{', ' + org if org else ''}, at the Stanford HCI seminar (CS547), {date}."
            item["paragraphs"] = [p for p in [s.get("abstract"), s.get("bio")] if p and i == 0]
            if s.get("page") and i == 0:
                item["source"], item["source_label"] = s["page"], "The seminar's page"
            item["credit"] = "Stanford HCI seminar, People, Computers, and Design (CS547), hosted by Terry Winograd and his successors." + (
                " Tape: Stanford University Archives, CS547 seminar videorecordings (SC1217)." if tape else "")
            if TRANSCRIPTS.get(date) and i == 0:
                item["transcript"] = TRANSCRIPTS[date]
            item["links"] = links
            items.append(item)
    spec = {
        "id": "seminarspace",
        "inherits": ["craftspace"],
        "room": "/machine/applications/seminarspace/",
        "title": "SeminarSpace: Stanford's HCI seminar, People, Computers, and Design, 1990 to now",
        "facets": {
            "decade": {}, "year": {}, "topic": {"suggested": sorted(TOPICS) + ["hci"]}, "org": {}, "speaker": {},
            "online": {"values": ["youtube", "scanned", "on-tape", "listed"]}, "person": {}, "kind": {},
        },
        "items": items,
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w") as fh:
        fh.write("# SeminarSpace (GENERATED by characters/terry-winograd/media/seminarspace.py from seminar/*.yml,\n"
                 "# cs547-archive.yml and seminar/sdr/*.yml; edit those, not this). Topics are a first pass, to be curated.\n")
        yaml.safe_dump(spec, fh, sort_keys=False, allow_unicode=True, width=110)
    on = lambda k: sum(1 for i in items if k in i["online"])
    print(f"{len(items)} talks: {on('youtube')} on YouTube, {on('scanned')} scanned, {on('on-tape')} on tape; into {OUT}")

if __name__ == "__main__":
    main()
