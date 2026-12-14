#!/bin/sh
# Run on the NeWS workstation as root, after build.sh nemacs: machine.sh 'sh /usr/local/src/nemacs/make-nemacs.sh'.
# Rebuilds NeMACS in /src/NeMACS on the source disk with the NeMACS repo's TrmPS.cps and TrmPS.c,
# which build.sh nemacs puts beside this file, and installs it as /usr/local/bin/emacs. Only the
# NeWS driver is made again: the tree's other sources are dated 1 January 1970, older than their
# objects. The source disk's writes are dropped at the halt; the binary is on the system disk.
NEWSHOME=/usr/NeWS; export NEWSHOME
PATH=$NEWSHOME/bin:$PATH; export PATH
L=/usr/local/src/nemacs/make.log
cd /src/NeMACS/src/D.term
cp /usr/local/src/nemacs/TrmPS.cps /usr/local/src/nemacs/TrmPS.c .
rm -f TrmPS.h TrmPS.o ../temacs
cd ..
make temacs > $L 2>&1
echo "nemacs: make temacs exit $?"
make installem >> $L 2>&1
echo "nemacs: make installem exit $?"
tail -5 $L
ls -l /usr/local/bin/emacs
echo "MACHINE BUILD DONE"
