#!/bin/sh
# Builds CMU Common Lisp's cores and Garnet on the machine, as root, with OpenWindows' X server
# running on the frame buffer, since Garnet opens the display while it compiles:
#   MACHINE_FB=cgthree machine.sh 'sh /usr/local/src/make-garnet.sh'
# build.sh lisp put CMU CL 18a in /usr/local/lib/cmucl and Garnet 3.0 in /usr/local/lib/garnet.
#  1. lisp.core again, with CLX and Hemlock in it, as CMU CL's own lib/config would make it.
#  2. Garnet compiled from that, its binaries moved to /usr/local/lib/garnet/bin by Garnet's
#     own garnet-after-compile.
#  3. garnet.core: that Lisp with all of Garnet loaded and the display let go, which
#     /usr/local/bin/garnet starts and reconnects. Loading Garnet's binaries takes minutes;
#     the core starts in seconds.
# The logs are /usr/local/lib/garnet/*.log. It ends by printing MACHINE BUILD DONE.
PATH=/usr/local/bin:/usr/openwin/bin:/usr/bin:/bin:/usr/ucb:/usr/etc; export PATH
OPENWINHOME=/usr/openwin; export OPENWINHOME
LD_LIBRARY_PATH=/usr/openwin/lib; export LD_LIBRARY_PATH
CMUCLLIB=/usr/local/lib/cmucl/lib; export CMUCLLIB
G=/usr/local/lib/garnet
L=/usr/local/lib/cmucl

# The X server, by itself: no window manager, nobody logged in to it.
/usr/openwin/bin/xnews :0 -nobanner > /tmp/xnews.log 2>&1 &
X=$!
DISPLAY=unix:0; export DISPLAY
n=0
until xset q > /dev/null 2>&1; do
	n=`expr $n + 1`
	if [ $n -gt 120 ]; then echo "xnews did not start"; cat /tmp/xnews.log; echo MACHINE BUILD DONE; exit 1; fi
	sleep 5
done
echo "xnews is up"

cd $G
if [ ! -f $L/lib/lisp.core.plain ]; then
	cp $L/lib/lisp.core $L/lib/lisp.core.plain
	lisp -core $L/lib/lisp.core.plain -noinit -load $G/make-core.lisp > $G/core.log 2>&1
	echo "lisp.core with CLX and Hemlock: exit $?"
	tail -5 $G/core.log
fi

if [ ! -d $G/bin ]; then
	lisp -noinit -load $G/compile-garnet.lisp > $G/compile.log 2>&1
	echo "garnet compile: exit $?"
	tail -15 $G/compile.log
	csh -f $G/garnet-after-compile > $G/after-compile.log 2>&1
	echo "garnet-after-compile: exit $?"
	tail -5 $G/after-compile.log
fi

lisp -noinit -load $G/save-garnet.lisp > $G/save.log 2>&1
echo "garnet.core: exit $?"
tail -10 $G/save.log
ls -l $L/lib/lisp.core $G/garnet.core

kill $X
chown -R 100 $G
echo MACHINE BUILD DONE
