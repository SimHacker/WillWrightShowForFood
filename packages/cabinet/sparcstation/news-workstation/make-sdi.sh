#!/bin/sh
# Builds Mark Weiser's SDI on the machine, as root: machine.sh 'sh /usr/local/src/sdi/make-sdi.sh',
# and make-on-machine.sh. build.sh sdi puts the source in /usr/local/src/sdi. Its makefile runs
# its own tools (genmessage, source_converter, makeversion) by name, so . is on the path. The
# game goes in /usr/local/bin, its man page in /usr/local/man/man6, and its score file, which
# everyone writes, in /usr/local/lib. The log stays beside the build.
cd /usr/local/src/sdi
PATH=.:/usr/bin:/bin:/usr/ucb:/usr/etc; export PATH
make clean > make.log 2>&1
make SCOREFILENAME=/usr/local/lib/sdi_scores sdi >> make.log 2>&1
echo "sdi: make exit $?"
tail -30 make.log
if [ -f sdi ]; then
	cp sdi /usr/local/bin/sdi
	chmod 755 /usr/local/bin/sdi
	mkdir -p /usr/local/man/man6
	cp sdi.man /usr/local/man/man6/sdi.6
	touch /usr/local/lib/sdi_scores
	chmod 666 /usr/local/lib/sdi_scores
	ls -l /usr/local/bin/sdi
fi
chown -R don.staff /usr/local/src/sdi
echo "MACHINE BUILD DONE"
