#!/bin/sh
# Run on the NeWS workstation as root, after build.sh emacs18:
# machine.sh 'sh /usr/emacs/make-emacs18.sh'.
# Builds GNU Emacs 18.57.98 with Don's TNT interface (PieMenus/Emacs/emacs-18.57-tnt) in place
# in /usr/emacs, where its paths.h puts the Lisp library, etc and tnt.ps: etc's programs first
# (make-docfile writes etc/DOC), then temacs, linked with OpenWindows 3's libcps.a and
# libwire.a, dumped with the Lisp preloaded as xemacs. bin/emacs18 runs it.
OPENWINHOME=/usr/openwin; export OPENWINHOME
PATH=$OPENWINHOME/bin:/usr/bin:/usr/ucb:/bin:/usr/etc; export PATH
L=/usr/emacs/make.log
cd /usr/emacs/etc
make > $L 2>&1
echo "emacs18: etc exit $?"
cd /usr/emacs/src
make OPENWINHOME=$OPENWINHOME >> $L 2>&1
echo "emacs18: src exit $?"
tail -8 $L
rm -f /usr/emacs/src/temacs
ls -l /usr/emacs/src/xemacs /usr/emacs/etc/DOC*
echo "MACHINE BUILD DONE"
