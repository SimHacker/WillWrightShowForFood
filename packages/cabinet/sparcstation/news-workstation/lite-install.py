#!/usr/bin/env python3
"""Writes recipes/news-workstation/lite-install.yml, the step lite-install, from Lite.ps.3.0.

A probe that includes it installs the Lite package as it is in this directory now, with the
lite files and patched util.ps from FrameMaker's copy of OpenWindows 2's NeWS library, by
typing Lite.ps.3.0 into a here-document on the console. Comment lines and blank lines are left
out, to type less; tabs become spaces. Run it again after changing Lite.ps.3.0."""

from pathlib import Path

here = Path(__file__).resolve().parent
out = here.parent / "recipes" / "news-workstation" / "lite-install.yml"

head = """\
# Written by news-workstation/lite-install.py from news-workstation/Lite.ps.3.0; run it again
# after changing Lite.ps.3.0, rather than editing this.
define:
  lite-install:
    about: >
      Installs the Lite 3 0 package from the console's shell: the lite files and util.ps (without
      its nullprocess and nullevent, its sleep calibration a constant) in NeWS/lite, and
      Lite.ps.3.0 in NeWS/packages.
    steps:
      - shell: su root -c 'mkdir -p /usr/openwin/share/etc/NeWS/lite; cp /home/framemaker/NeWS/lite*.ps /usr/openwin/share/etc/NeWS/lite'
      - shell: sed -e '/^\\/nullprocess/d' -e '/^\\/nullevent/d' -e 's/100 {0 reallysleep} timefor .5 add cvi 256.0 div 256.0 div 5.0 mul/0.0001/' /home/framemaker/NeWS/util.ps > /tmp/util.ps
      - shell: su root -c 'cp /tmp/util.ps /usr/openwin/share/etc/NeWS/lite/util.ps'
      - shell: cat > /tmp/Lite.ps.3.0 << 'EOF'
"""

tail = """\
      - shell: EOF
      - shell: su root -c 'cp /tmp/Lite.ps.3.0 /usr/openwin/share/etc/NeWS/packages/Lite.ps.3.0'
"""

lines = []
for line in (here / "Lite.ps.3.0").read_text().splitlines():
    line = line.expandtabs(4).rstrip()
    if not line.strip() or line.lstrip().startswith("%"):
        continue
    if len(line) > 190:
        raise SystemExit(f"too long to type: {line}")
    quoted = line.replace("\\", "\\\\").replace('"', '\\"')
    lines.append(f'      - shell: "{quoted}"\n')

out.write_text(head + "".join(lines) + tail)
print(f"{out}: {len(lines)} lines")
