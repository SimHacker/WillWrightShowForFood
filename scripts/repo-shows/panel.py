#!/usr/bin/env python3
"""Growing panels: render a show's questions.yml as questions.md, and list a person's seats.

  panel.py render <show>        write repo-shows/<show>/questions.md, one seat per panelist
  panel.py seats <character>    markdown list of questions waiting for <character> on every panel,
                                with absolute GitHub links, for pasting into an invitation

Format: process/growing-panels.md · Fields: schemas/question-tree.yml#panel
"""

from __future__ import annotations

import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
SHOWS = ROOT / "repo-shows"
BLOB = "https://github.com/SimHacker/WillWrightShowForFood/blob/main"


def load(show: str) -> dict:
    return yaml.safe_load((SHOWS / show / "questions.yml").read_text()) or {}


def panels() -> list[str]:
    return sorted(p.parent.name for p in SHOWS.glob("*/questions.yml"))


def addressees(q: dict) -> list[str]:
    to = q.get("to", [])
    return ["all"] if to in ("all", ["all"]) else ([to] if isinstance(to, str) else list(to))


def waiting_for(q: dict, who: str) -> bool:
    to = addressees(q)
    if who not in to and to != ["all"]:
        return False
    return not any(a.get("by") == who for a in q.get("answers") or [])


def title_of(show: str) -> str:
    readme = SHOWS / show / "README.md"
    if readme.exists():
        for line in readme.read_text().splitlines():
            if line.startswith("# "):
                return line[2:].strip()
    return show


def name_of(cid: str) -> str:
    card = ROOT / "characters" / cid / "CHARACTER.yml"
    if card.exists():
        try:
            data = yaml.safe_load(card.read_text()) or {}
            for key in ("name", "display_name"):
                if isinstance(data.get(key), str):
                    return data[key]
            if isinstance(data.get("character"), dict) and data["character"].get("name"):
                return data["character"]["name"]
        except yaml.YAMLError:
            pass
    return cid.replace("-", " ").title()


def answer_line(a: dict) -> str:
    where = a.get("where")
    how = " ".join(str(x) for x in (a.get("medium"), a.get("date")) if x)
    link = f" — [{how or 'answer'}]({where})" if where else (f" — {how}" if how else "")
    return f"  - **{name_of(a.get('by', '?'))}**{link}"


def question_block(q: dict, show_rel: str = "") -> list[str]:
    to = addressees(q)
    who = "everyone" if to == ["all"] else ", ".join(name_of(c) for c in to)
    out = [f"### {q['id']}", "", f"*To {who}. Asked by {name_of(q.get('by', 'don-hopkins'))}"
           + (f", {q['asked']}" if q.get("asked") else "")
           + (f", following [{q['follows']}](#{q['follows']})" if q.get("follows") else "")
           + (f". Segment: [{q['segment']}]({show_rel}{q['segment']})" if q.get("segment") else "")
           + ".*", ""]
    if q.get("premise"):
        out += [f"**Premise** ({q.get('confidence', 'unrated')} confidence, ours): {q['premise']}", ""]
    out += [q["question"].strip(), ""]
    if q.get("why"):
        out += [f"Why we ask: {q['why']}", ""]
    answers = q.get("answers") or []
    out += (["**Answers:**", *[answer_line(a) for a in answers], ""] if answers
            else ["*No answers yet.*", ""])
    return out


def render(show: str) -> Path:
    data = load(show)
    qs = data.get("questions") or []
    people = (data.get("panel") or {}).get("panelists") or []
    title = title_of(show)
    lines = [
        f"# {title} — the panel so far",
        "",
        "*Questions waiting for each panelist, answered live, by email, in a pull request, on video or"
        " in a call, whenever suits. Rendered from [`questions.yml`](questions.yml); see"
        " [growing panels](../../process/growing-panels.md).*",
        "",
        "## Seats",
        "",
    ]
    for cid in people:
        n = sum(waiting_for(q, cid) for q in qs)
        lines.append(f"- [{name_of(cid)}](#seat-{cid}): {n} waiting")
    lines += ["", "## Everyone", ""]
    for q in qs:
        if addressees(q) == ["all"]:
            lines += question_block(q)
    for cid in people:
        mine = [q for q in qs if cid in addressees(q)]
        lines += [f'<a id="seat-{cid}"></a>', "", f"## {name_of(cid)}", "",
                  f"[{name_of(cid)}'s page](../../characters/{cid}/) · plus the questions for everyone above", ""]
        for q in mine:
            lines += question_block(q)
        if not mine:
            lines += ["*Only the questions for everyone, so far.*", ""]
    sittings = data.get("sittings") or []
    lines += ["## Sittings", ""]
    lines += ([f"- {s.get('date', '?')}: {', '.join(name_of(c) for c in s.get('roster', []))}"
               + (f" — [recording]({s['recording']})" if s.get("recording") else "") for s in sittings]
              or ["*None yet. The panel is growing by correspondence.*"])
    lines += ["", f"↑ [{title}](README.md)", ""]
    path = SHOWS / show / "questions.md"
    path.write_text("\n".join(lines))
    return path


def seats(who: str) -> str:
    out = []
    for show in panels():
        qs = [q for q in load(show).get("questions") or [] if waiting_for(q, who)]
        if not qs:
            continue
        out.append(f"- [**{title_of(show)}**]({BLOB}/repo-shows/{show}/questions.md#seat-{who}):"
                   f" {len(qs)} question{'s' if len(qs) != 1 else ''} waiting")
        for q in qs:
            out.append(f"  - {' '.join(q['question'].split())}")
    return "\n".join(out) or f"No questions waiting for {who}."


def main(argv: list[str]) -> int:
    if len(argv) != 3 or argv[1] not in ("render", "seats"):
        print(__doc__)
        return 2
    if argv[1] == "render":
        targets = panels() if argv[2] == "all" else [argv[2]]
        for show in targets:
            print(render(show).relative_to(ROOT))
    else:
        print(seats(argv[2]))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
