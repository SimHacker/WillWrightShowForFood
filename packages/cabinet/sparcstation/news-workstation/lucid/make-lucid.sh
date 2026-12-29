#!/bin/sh
# Run on the NeWS workstation as root, after build.sh lucid:
# machine.sh 'sh /usr/local/lucid/make-lucid.sh'.
# Installs Lucid C 3.1 (ANSI C) and Lucid C++ 3.1p1 from the kits build.sh put in /usr/local/lucid
# as their READMEs say: INSTALL-lcc unpacks lcc.tar.Z and runs config/lcc.build, which links the
# compiler driver here with Sun's cc and writes lib/license.dat. lcc.build asks for the 30-day
# trial password Lucid issued, the site name and the expiration date; it takes any, and the
# driver checks the key when it runs, so this installs with the placeholder NOKEY and no
# expiration date. With a real key, edit the FEATURE line in each lib/license.dat, or run
# config/lcc.build again in its directory. The driver is told to find its library, bin and
# include directories from where it is run, so the trees can move.
PATH=/usr/bin:/usr/ucb:/bin:/usr/etc; export PATH
L=/usr/local/lucid/make.log
: > $L
for d in lucid-c-sun4-3.1 lucid-c-sun4-3.1p1; do
	cd /usr/local/lucid/$d || exit 1
	# INSTALL-lcc unpacks lcc.tar.Z, removes both and runs config/lcc.build; after that,
	# lcc.build alone. Its answers: OK to proceed, find the directories from where lcc runs,
	# the password, the site, no expiration date, correct. (SunOS's sh has no printf.)
	if [ -f INSTALL-lcc ]; then run="sh INSTALL-lcc"; else run=config/lcc.build; fi
	$run >> $L 2>&1 <<ANSWERS
y
y
NOKEY
tumtum

y
ANSWERS
	echo "lucid: $d exit $?"
	ls -l bin lib/license.dat
	cat lib/license.dat
done
cd /tmp
cp /usr/local/lucid/lucid-c-sun4-3.1/config/hello.c /tmp/lucid-hello.c 2>/dev/null
/usr/local/lucid/lucid-c-sun4-3.1/bin/lcc -o /tmp/lucid-hello /tmp/lucid-hello.c
echo "lucid: lcc hello exit $?"
tail -30 $L
echo "MACHINE BUILD DONE"
