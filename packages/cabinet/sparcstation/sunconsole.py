#!/usr/bin/env python3
"""Run MAME's SPARCstation 1 with ttya as the console, on a socket, so a script can work it.

With no frame buffer in slot 1 and no keyboard, OpenBoot and SunOS use ttya. MAME's null modem
carries ttya over a TCP connection to this program. Everything the machine prints is appended
to <workdir>/console.log; anything written to the FIFO <workdir>/console.in is typed at it.

    sunconsole.py serve [--cdrom [ISO]] [--fb [CARD]] [--hd FILE] [--ram 32m]   run until MAME exits
    sunconsole.py type 'b cdrom'                       type a line (adds a carriage return)
    sunconsole.py wait 'ok ' [--timeout 300]           wait until the log ends with a match
    sunconsole.py run 'ls /' [--timeout 600]           type a command, print its output up to '# '
    sunconsole.py tail [N]                             print the last N lines of the log
    sunconsole.py screen                               the log as a VT100 shows it (needs pyte)
    sunconsole.py snap                                 screenshot of the frame buffer
    sunconsole.py key 'root'                           type on the emulated keyboard (--fb)
    sunconsole.py stop                                 end MAME cleanly (saves the NVRAM)

The README in this directory has the order of steps.
"""
import argparse
import os
import re
import signal
import socket
import subprocess
import sys
import threading
import time

W = os.environ.get("SPARC_WORK", os.path.expanduser("~/GroundUp/git/sparcstation"))
LOG = os.path.join(W, "console.log")
FIFO = os.path.join(W, "console.in")
PIDS = os.path.join(W, "serve.pid")
CONTROL = os.path.join(W, "control.cmd")
HERE = os.path.dirname(os.path.abspath(__file__))
# MAME built by scripts/sparc-build-mame.sh if there is one, else the one on PATH.
BUILT = os.path.join(W, "mame-src", "sun")
MAME = os.environ.get("SPARC_MAME") or (BUILT if os.path.exists(BUILT) else "mame")
PORT = int(os.environ.get("SPARC_PORT", "2350"))


def mame_args(a):
	args = [MAME, "sun4_60", "-rompath", os.path.join(W, "roms"), "-skip_gameinfo",
		"-nvram_directory", os.path.join(W, "nvram"), "-cfg_directory", os.path.join(W, "cfg"),
		"-rs232a", "null_modem", "-bitb", f"socket.127.0.0.1:{PORT}",
		# Target 3, where an SS1's root disk is: SunOS calls it sd0 and the PROM boots it by default.
		"-scsibus:0", ""]
	if a.hd2:
		# A second disk on target 1. MAME numbers the disks in target order, so the root disk on
		# target 3 is then -hard2.
		args += ["-scsibus:1", "harddisk", "-scsibus:3", "harddisk", "-hard1", a.hd2, "-hard2", a.hd]
	else:
		args += ["-scsibus:1", "", "-scsibus:3", "harddisk", "-hard", a.hd]
	if a.cdrom:
		args += ["-scsibus:6", "cdrom", "-cdrom", os.path.join(W, "dl", a.cdrom)]
	if a.ram:
		args += ["-ram", a.ram.lower()]
	# MAME on macOS starts full screen on its own Space and takes the keyboard, even with
	# -video none, unless told to use a window.
	args += ["-window", "-nomaximize", "-autoboot_script", os.path.join(HERE, "control.lua")]
	if a.fb:
		# -noui_mouse: otherwise MAME's own interface takes the left button.
		args += ["-slot1", a.fb, "-mouse", "-noui_mouse"]
	else:
		args += ["-slot1", "", "-keyboard", "", "-video", "none", "-sound", "none",
			"-keyboardprovider", "none", "-mouseprovider", "none"]
	# Unthrottled, the OS's clock runs several times faster than the wall's, and so do its key
	# repeats, so a session with a screen runs at the real machine's speed unless --fast.
	if not (a.throttle or (a.fb and not a.fast)):
		args += ["-nothrottle"]
	if a.log:
		args += ["-log"]
	return args


def serve(a):
	if not os.path.exists(FIFO):
		os.mkfifo(FIFO)
	ls = socket.socket()
	ls.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
	ls.bind(("127.0.0.1", PORT))
	ls.listen(1)
	ls.settimeout(30)
	out = open(os.path.join(W, "mame.log"), "w")
	if os.path.exists(CONTROL):
		os.remove(CONTROL)
	env = dict(os.environ, SPARC_CONTROL=CONTROL)
	p = subprocess.Popen(mame_args(a), cwd=W, stdout=out, stderr=subprocess.STDOUT, env=env)
	with open(PIDS, "w") as f:
		f.write(f"{os.getpid()} {p.pid}\n")
	c, _ = ls.accept()
	log = open(LOG, "ab", buffering=0)
	log.write(b"\n--- serve %s ---\n" % time.strftime("%Y-%m-%d %H:%M:%S").encode())

	def typer():
		while True:
			with open(FIFO, "rb") as f:
				for line in f:
					for ch in line:
						c.sendall(bytes([ch]))
						time.sleep(0.01)

	threading.Thread(target=typer, daemon=True).start()
	c.settimeout(1)
	while p.poll() is None:
		try:
			d = c.recv(4096)
		except socket.timeout:
			continue
		if not d:
			break
		log.write(d)
	p.wait()
	print("mame exited", p.returncode)


def snap(a):
	"""A screenshot of the frame buffer, through control.lua, into <workdir>/snap."""
	with open(CONTROL, "w") as f:
		f.write("snap\n")


def key(a):
	"""Type on the emulated keyboard (with --fb), through control.lua and MAME's natural
	keyboard; a line ends with Return unless --raw."""
	with open(CONTROL, "w") as f:
		f.write("key " + a.text + ("" if a.raw else "{ENTER}") + "\n")


def alive(pid):
	try:
		os.kill(pid, 0)
		return True
	except ProcessLookupError:
		return False


def stop(a):
	"""Ask MAME to exit through control.lua, which saves the NVRAM; if it is still running after
	ten seconds, SIGTERM and then SIGKILL, which lose it."""
	try:
		pids = [int(x) for x in open(PIDS).read().split()]
	except FileNotFoundError:
		sys.exit("nothing to stop")
	with open(CONTROL, "w") as f:
		f.write("exit\n")
	for _ in range(20):
		if not alive(pids[-1]):
			break
		time.sleep(0.5)
	else:
		print("MAME did not exit; killing it, so the NVRAM is not saved")
	for sig in (signal.SIGTERM, signal.SIGKILL):
		if not any(alive(pid) for pid in pids):
			break
		for pid in reversed(pids):
			try:
				os.kill(pid, sig)
			except ProcessLookupError:
				pass
		time.sleep(3)
	# A serve started since may have written its own pids.
	try:
		if [int(x) for x in open(PIDS).read().split()] == pids:
			os.remove(PIDS)
	except FileNotFoundError:
		pass


def type_line(a):
	s = a.text.encode("latin1").decode("unicode_escape")
	with open(FIFO, "w") as f:
		f.write(s if a.raw else s + "\r")


def log_text():
	"""The log as text. SunOS runs ttya at 7 bits, even parity, so bit 7 is the parity bit and
	is dropped here; console.log keeps the bytes as they came."""
	try:
		with open(LOG, "rb") as f:
			return bytes(b & 0x7f for b in f.read()).decode("latin1")
	except FileNotFoundError:
		return ""


def wait(a):
	pat = re.compile(a.pattern + r"\s*$")
	t = time.time()
	while time.time() - t < a.timeout:
		if pat.search(log_text()[-400:]):
			print(log_text()[-a.show:])
			return
		time.sleep(0.5)
	print(log_text()[-a.show:])
	sys.exit("timed out waiting for " + a.pattern)


def run(a):
	"""Type a command and print what it prints, up to the next shell prompt."""
	start = len(log_text())
	type_line(a)
	pat = re.compile(a.prompt + r"\s*$")
	t = time.time()
	while time.time() - t < a.timeout:
		time.sleep(0.5)
		new = log_text()[start:]
		lines = new.split("\n", 1)
		if len(lines) > 1 and pat.search(lines[1]):
			print(lines[1].replace("\r", "").rstrip())
			return
	print(log_text()[start:].replace("\r", ""))
	sys.exit("timed out waiting for the prompt")


def tail(a):
	print("\n".join(log_text().replace("\r", "").split("\n")[-a.n:]))


def screen(a):
	"""The console as a VT100 would show it, for full-screen programs such as Solaris's
	installer. Replays the log from the last screen clear (ESC [ J). Needs pyte."""
	import pyte
	text = log_text()
	start = text.rfind("\x1b[H\x1b[J")
	scr = pyte.Screen(80, 24)
	stream = pyte.Stream(scr)
	stream.feed(text[max(start, 0):] if start >= 0 else text[-4000:])
	for row in scr.display:
		print(row.rstrip())


def main():
	ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
	sub = ap.add_subparsers(dest="cmd", required=True)
	s = sub.add_parser("serve")
	s.add_argument("--cdrom", nargs="?", const="SunOS-4.1.3-SPARC.iso",
		help="put a CD from <workdir>/dl on SCSI id 6 (the SunOS 4.1.3 CD if none named)")
	s.add_argument("--ram", help="the RAM slot, 4m to 64m (16m if not given)")
	s.add_argument("--fb", nargs="?", const="bwtwo", choices=["bwtwo", "cgthree", "turbogx", "turbogxp"],
		help="a frame buffer in slot 1 (bwtwo if none named), with the keyboard and mouse")
	s.add_argument("--throttle", action="store_true", help="run at the real machine's speed (the default with --fb)")
	s.add_argument("--fast", action="store_true", help="with --fb, run as fast as the Mac can")
	s.add_argument("--log", action="store_true", help="MAME's logerror output to <workdir>/error.log")
	s.add_argument("--hd", default=os.path.join(W, "disks", "sunos413.hd"))
	s.add_argument("--hd2", help="a second disk, on SCSI target 1")
	s.set_defaults(f=serve)
	t = sub.add_parser("type")
	t.add_argument("text")
	t.add_argument("--raw", action="store_true", help="no carriage return; \\r and \\x03 escapes work")
	t.set_defaults(f=type_line)
	w = sub.add_parser("wait")
	w.add_argument("pattern")
	w.add_argument("--timeout", type=float, default=300)
	w.add_argument("--show", type=int, default=1500)
	w.set_defaults(f=wait)
	r = sub.add_parser("run")
	r.add_argument("text")
	r.add_argument("--prompt", default=r"(^|\n)# ", help="regex for the prompt that ends the output")
	r.add_argument("--timeout", type=float, default=600)
	r.set_defaults(f=run, raw=False)
	l = sub.add_parser("tail")
	l.add_argument("n", nargs="?", type=int, default=40)
	l.set_defaults(f=tail)
	sub.add_parser("screen").set_defaults(f=screen)
	sub.add_parser("snap").set_defaults(f=snap)
	k = sub.add_parser("key")
	k.add_argument("text")
	k.add_argument("--raw", action="store_true", help="no Return at the end")
	k.set_defaults(f=key)
	sub.add_parser("stop").set_defaults(f=stop)
	a = ap.parse_args()
	a.f(a)


if __name__ == "__main__":
	main()
