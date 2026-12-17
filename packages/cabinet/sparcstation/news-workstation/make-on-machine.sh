#!/bin/sh
# Run on the NeWS workstation itself, as root (machine.sh types it): builds the C parts for SPARC.
# build.sh puts this file at /usr/local/src/make-on-machine.sh. The logs stay beside the builds.

# GoodNeWS 1.2: bin.SUN4 gets bin.SUN3's PostScript and data, then make installs the programs.
NEWSHOME=/usr/NeWS; export NEWSHOME
GNHOME=/usr/local/goodnews; export GNHOME
PATH=$NEWSHOME/bin:$PATH; export PATH
cd $GNHOME
find . -name .make.state -exec rm {} \;
mkdir bin.SUN4
for f in bin.SUN3/*; do
	case `basename $f` in
	drawps | dvi2ps | dvinews | gf2vfont | newsmon | plot2 | scrabble | term) ;;
	*) cp $f bin.SUN4 ;;
	esac
done
rm bin
ln -s bin.SUN4 bin
# gf2vfont's main falls off its end: on SPARC the exit status is what the register held, and
# dvinews, which runs it to make a TeX font for NeWS, takes nonzero as failure.
grep -s 'exit(0);' tools/dvinews/gf2vfont.c ||
	awk '{print} /fclose\(gfin\);/{print "\texit(0);"}' tools/dvinews/gf2vfont.c > /tmp/gf2vfont.c &&
	cp /tmp/gf2vfont.c tools/dvinews/gf2vfont.c
make -k install > $GNHOME/make-sun4.log 2>&1
echo "goodnews: make exit $?"
# Makefile.param's .ps rule makes tools/mterm/mterm, the psh script, of mterm.ps, the terminal's
# PostScript methods, and installs that; bin.SUN3 has the script.
cp bin.SUN3/mterm tools/mterm/mterm
cp bin.SUN3/mterm bin.SUN4/mterm
ls -l bin.SUN4

# The SimCity key generator.
cd /usr/local/src/simcity-keygen
cc -O -o /usr/local/bin/simcity-keygen keygen.c > make.log 2>&1
echo "keygen: cc exit $?"
ls -l /usr/local/bin/simcity-keygen
# Mark Weiser's SDI, from its source in /usr/local/src/sdi (build.sh sdi).
sh /usr/local/src/sdi/make-sdi.sh | grep -v 'MACHINE BUILD DONE'
echo "MACHINE BUILD DONE"
