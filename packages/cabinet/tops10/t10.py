#!/usr/bin/env python3
"""Log in on a DC10 line of the running SIMH TOPS-10 and type commands.

  python3 t10.py [--user 100,100 --password demo1] [--keep] 'CMD' ['CMD' ...]

Each CMD is typed with a Return, then the line is read until TOPS-10's dot prompt (or a
program's * prompt) has been quiet for a moment. A CMD starting with '~' is typed without
a Return. A CMD starting with '=' is typed, then read until the line is quiet for 3 seconds
(for programs like MUD whose prompts are neither). Everything the line prints goes to stdout. Without --keep the job logs out.
"""
import re
import socket
import sys
import time

IAC = 255


def strip(data: bytes) -> bytes:
    out = bytearray()
    i = 0
    while i < len(data):
        b = data[i]
        if b == IAC and i + 1 < len(data):
            cmd = data[i + 1]
            i += 3 if cmd in (251, 252, 253, 254) else 2
            continue
        out.append(b & 0x7F)
        i += 1
    return bytes(out)


class Line:
    def __init__(self, port=10603):
        self.s = socket.create_connection(("127.0.0.1", port))
        self.s.settimeout(0.2)
        self.buf = ""

    def read(self, quiet=1.5, until=None, most=120):
        t0 = time.time()
        last = time.time()
        got = ""
        while time.time() - t0 < most:
            try:
                d = self.s.recv(4096)
                if not d:
                    break
                t = strip(d).decode("latin1")
                got += t
                sys.stdout.write(t)
                sys.stdout.flush()
                last = time.time()
            except socket.timeout:
                pass
            tail = got[-200:]
            if until and re.search(until, tail) and time.time() - last > 0.3:
                break
            if not until and got and time.time() - last > quiet:
                break
        return got

    def send(self, text):
        time.sleep(0.5)
        for ch in text:
            self.s.sendall(ch.encode("latin1"))
            time.sleep(0.02)


def simh(command, port=10690):
    """A command to SIMH's remote console (run.ini's `set remote telnet=10690`), the machine running on."""
    s = socket.create_connection(("127.0.0.1", port))
    s.settimeout(0.3)
    end = time.time() + 1.5
    while time.time() < end:
        try:
            s.recv(4096)
        except socket.timeout:
            pass
    s.sendall(command.encode("latin1") + b"\r")
    got = b""
    end = time.time() + 1.5
    while time.time() < end:
        try:
            got += s.recv(4096)
        except socket.timeout:
            pass
    s.close()
    sys.stdout.write("[simh] " + strip(got).decode("latin1").strip() + "\n")


def main():
    args = sys.argv[1:]
    user, password, keep = "100,100", "demo1", False
    if "--user" in args:
        i = args.index("--user"); user = args[i + 1]; del args[i:i + 2]
    if "--password" in args:
        i = args.index("--password"); password = args[i + 1]; del args[i:i + 2]
    if "--keep" in args:
        args.remove("--keep"); keep = True
    ln = Line()
    ln.send("\r")
    ln.read(until=r"\.\s*$", most=20)
    time.sleep(3)
    ln.send(f"login {user}\r")
    ln.read(until=r"[Pp]assword:\s*$", most=20)
    ln.send(password + "\r")
    ln.read(until=r"\n\.\s*$", most=30)
    for c in args:
        if c.startswith("@"):
            simh(c[1:])
            continue
        if c.startswith("="):
            ln.send(c[1:] + "\r")
            ln.read(quiet=3, most=60)
            continue
        if c.startswith("~"):
            ln.send(c[1:].encode().decode("unicode_escape"))
        else:
            ln.send(c + "\r")
        ln.read(until=r"[\n\t][.*/]\s*$", most=180)
    if not keep:
        ln.send("\x03\x03")
        ln.read(quiet=0.5, most=3)
        ln.send("kjob/f\r")
        ln.read(quiet=1.5, most=20)


if __name__ == "__main__":
    main()
