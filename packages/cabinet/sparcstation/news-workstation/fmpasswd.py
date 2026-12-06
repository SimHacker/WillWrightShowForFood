#!/usr/bin/env python3
# FrameMaker 2.1's fixed-license passwords, the lines of ~/.fminit2.0/framepasswd:
#
#   fmpasswd.py [--date DDMMYYYY] hostid...     P/<hostid>/<product>/<date>/<password>/ per product
#   fmpasswd.py --check framepasswd             each line's password, worked out again
#
# Frame gave these out by phone for a machine's hostid. maker2ol.exe 2.1.1 (0x18b3b8 and its
# callers) checks a line so: the type, hostid and date have '/' made '.', 'o' and 'O' made '0'
# and letters upper case; the three are interleaved a character each (each starting over when
# it runs out) into 24 characters; each 8 of those goes through DES crypt(3) with a salt for the
# product's first letter, and 4 characters after the salt are kept; and of those 12, after the
# same changes, a letter becomes its code mod 10 and '.' becomes 0. Tenox's three lines for QEMU's
# hostid 80123456 come out the same.
import argparse, ctypes, ctypes.util

SALTS = {'D': 'BB', 'I': 'BC', 'M': 'ZZ', 'V': 'LG', 'W': 'NZ'}
PRODUCTS = ['MAKER', 'IMAKER', 'VIEWER']

libc = ctypes.CDLL(ctypes.util.find_library('crypt') or None)
libc.crypt.restype = ctypes.c_char_p
libc.crypt.argtypes = [ctypes.c_char_p, ctypes.c_char_p]


def fold(s):
	return ''.join('.' if c == '/' else '0' if c in 'oO' else c.upper() for c in s)


def password(kind, hostid, product, date):
	fields = [fold(hostid), fold(kind), fold(date)]
	key = ''.join(f[i % len(f)] for i in range(8) for f in fields)
	salt = SALTS[product[0]].encode()
	hashed = ''.join(libc.crypt(key[at:at + 8].encode(), salt).decode()[2:6] for at in (0, 8, 16))
	return ''.join(str(ord(c) % 10) if 'A' <= c <= 'Z' else '0' if c == '.' else c for c in fold(hashed))


def main():
	p = argparse.ArgumentParser()
	p.add_argument('hostids', nargs='*')
	p.add_argument('--date', default='31122099')
	p.add_argument('--check')
	a = p.parse_args()
	if a.check:
		for line in open(a.check):
			kind, hostid, product, date, given = line.strip().split('/')[:5]
			made = password(kind, hostid, product, date)
			print(line.strip(), 'ok' if made == given else f'differs: {made}')
		return
	for hostid in a.hostids:
		for product in PRODUCTS:
			print(f'P/{hostid.upper()}/{product}/{a.date}/{password("P", hostid, product, a.date)}/')


main()
