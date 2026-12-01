#!/usr/bin/env python3
"""Answer Solaris 2.1's installer on ttya through sunconsole.py, from the PROM's > prompt to the
start of the software installation (README.md, "Solaris 2.1"). Run with SPARC_WORK and
SPARC_PORT set for the machine, with `serve --cdrom <the Solaris CD>` running and the disk
already labelled. The root password question at the end is left to answer by hand."""
import os
import re
import subprocess
import sys
import time

SC = [sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "sunconsole.py")]


def sc(*args, check=True):
	return subprocess.run(SC + list(args), capture_output=True, text=True, check=check).stdout


def screen_has(pat, timeout=600):
	t = time.time()
	while time.time() - t < timeout:
		s = sc("screen")
		if re.search(pat, s):
			return s
		time.sleep(2)
	print(sc("screen"))
	sys.exit("timed out waiting for " + pat)


def key(s, pause=1.5):
	sc("type", "--raw", s)
	time.sleep(pause)


def step(name):
	print(time.strftime("%H:%M:%S"), name, flush=True)


step("PROM")
sc("wait", r">", "--timeout", "200")
sc("type", "n")
sc("wait", "ok", "--timeout", "30")
sc("type", "boot cdrom")
step("kernel")
sc("wait", r"press Return:", "--timeout", "900")
sc("type", "3")
screen_has(r"Hostname:")
step("hostname")
sc("type", "sol21")
screen_has(r"connected to a network")
key(r"\r")
screen_has(r"Connected to network:")
key(r"\x0e"); key(r"\r")
screen_has(r"geographic region")
for _ in range(5):
	key(r"\x0e")
key(r"\r")
screen_has(r"Middle Europe")
for _ in range(4):
	key(r"\x0e")
key(r"\r")
screen_has(r"current date and time")
step("date")
for _ in range(5):
	key(r"\r", 4)
	if "current date and time" not in sc("screen"):
		break
screen_has(r"Time zone:")
key(r"\x0e"); key(r"\r")
screen_has(r"Suninstall Main Menu")
step("quick install")
key("a", 5)
key(r"\r")
screen_has(r"Ready to quick install")
key(r"\r")
screen_has(r"Reboot after installation", 900)
sc("type", "y")
step("installing")
