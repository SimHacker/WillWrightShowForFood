#!/bin/sh
# Run on the NeWS workstation itself, as root: machine.sh 'sh /usr/local/src/make-tools.sh'.
# build.sh tools puts it at /usr/local/src/make-tools.sh and the sources on the source disk.
#
# From /src/gnu: GNU make 3.79.1, installed as gmake; gcc 2.7.2.3 for C and C++, built by Sun's
# cc and then again by itself; libg++ 2.7.2. All into /usr/local. Then the Self 4.0 VM from
# /src/self-4.0, built with them, to /usr/local/self-4.0/Self.built.
#
# The work is in /home/build, removed at the end. A step whose result is already installed is
# skipped, so a run that stopped can be run again. The logs are in /usr/local/src/tools-logs,
# on /usr, since SunOS's mv cannot move a directory from /home to there.

B=/home/build
L=/usr/local/src/tools-logs
PATH=/usr/local/bin:/usr/ucb:/usr/bin:/bin:/usr/etc; export PATH
mkdir -p $B $L

say() {
	echo "make-tools: $* (`date`)"
}

# fail <what> <log>: the end of the log, and stop with /home/build left for a look.
fail() {
	say "$1 failed; the end of $2:"
	tail -40 $2
	echo "MACHINE BUILD DONE"
	exit 1
}

# copy <name> <from>: a fresh copy of a source tree into /home/build.
copy() {
	rm -rf $B/$1
	(cd $2 && tar cf - $1) | (cd $B && tar xf -)
}

if [ ! -x /usr/local/bin/gmake ]; then
	say "GNU make 3.79.1"
	copy make-3.79.1 /src/gnu
	cd $B/make-3.79.1
	CC=cc ./configure --prefix=/usr/local --program-prefix=g > $L/make.log 2>&1 || fail make $L/make.log
	sh build.sh >> $L/make.log 2>&1 || fail make $L/make.log
	./make install >> $L/make.log 2>&1 || fail make $L/make.log
	rm -rf $B/make-3.79.1
fi
ls -l /usr/local/bin/gmake

if [ ! -x /usr/local/bin/gcc ]; then
	say "gcc 2.7.2.3, by cc"
	copy gcc-2.7.2.3 /src/gnu
	cd $B/gcc-2.7.2.3
	./configure --prefix=/usr/local > $L/gcc-configure.log 2>&1 || fail gcc $L/gcc-configure.log
	gmake CC=cc LANGUAGES="c c++" > $L/gcc-cc.log 2>&1 || fail gcc $L/gcc-cc.log
	gmake stage1 > $L/gcc-stage1.log 2>&1 || fail gcc $L/gcc-stage1.log
	say "gcc 2.7.2.3, by itself"
	gmake CC="stage1/xgcc -Bstage1/" CFLAGS="-O2" LANGUAGES="c c++" > $L/gcc-gcc.log 2>&1 || fail gcc $L/gcc-gcc.log
	gmake install CC="stage1/xgcc -Bstage1/" CFLAGS="-O2" LANGUAGES="c c++" > $L/gcc-install.log 2>&1 || fail gcc $L/gcc-install.log
	rm -rf $B/gcc-2.7.2.3
fi
gcc -v

if [ ! -f /usr/local/lib/libg++.a ]; then
	say "libg++ 2.7.2"
	copy libg++-2.7.2 /src/gnu
	cd $B/libg++-2.7.2
	./configure --prefix=/usr/local > $L/libg++.log 2>&1 || fail libg++ $L/libg++.log
	gmake CC=gcc CXX=gcc > $L/libg++-make.log 2>&1 || fail libg++ $L/libg++-make.log
	gmake install > $L/libg++-install.log 2>&1 || fail libg++ $L/libg++-install.log
	rm -rf $B/libg++-2.7.2
fi
ls -l /usr/local/lib/libg++.a

# Self's makefiles are GNU make's and call it as make. The working tree is the source copy;
# bin/sun4 has the release's own build tools (lock_run, skipComments and the rest). lock_run
# runs each compile and hides its status from make, so only the Self file says it worked.
# The X11 headers are OpenWindows', and the glue for Xlib, stat, termcap and the maths library
# is built in objects/glue/sun4 before the VM links it.
#
# The copy is changed for this machine and this compiler. link.make asks for -msupersparc,
# which in gcc 2.7 means the V8 multiply and divide instructions that an SS2 lacks; it gets
# -fno-access-control in its place, since g++ 2.7 refuses the private members that 2.6.0, the
# release's compiler, let codeSlotsMap.c use. frame.c converts between frame and halfFrame, its
# private base, which g++ 2.7 refuses with or without access control, so frame.o is compiled
# with private as public; access changes neither layout nor names, so it links with the rest.
# hprofiler.c stops g++ 2.7 with an internal error at -O, so it is compiled without -O and -g.
# A changed tree a failed run left is kept.
if [ ! -x /usr/local/self-4.0/Self.built ]; then
	say "the Self 4.0 VM"
	T=$B/self-4.0/vm/templates/link.make
	if [ ! -f $T ] || grep -s msupersparc $T > /dev/null; then
		copy self-4.0 /src
		sed 's/-msupersparc/-fno-access-control/' $T > $T.new && mv $T.new $T
		grep -s msupersparc $T && fail "the Self VM" $T
		echo 'hprofiler.o: CFLAGS = -fno-defer-pop' >> $B/self-4.0/vm/sun4/optimized/Makefile
	fi
	M=$B/self-4.0/vm/sun4/optimized/Makefile
	grep -s '^frame.o:' $M > /dev/null || echo 'frame.o: CFLAGS += -Dprivate=public' >> $M
	C_INCLUDE_PATH=/usr/openwin/include; CPLUS_INCLUDE_PATH=/usr/openwin/include
	export C_INCLUDE_PATH CPLUS_INCLUDE_PATH
	mkdir -p $B/gnubin
	rm -f $B/gnubin/make
	ln -s /usr/local/bin/gmake $B/gnubin/make
	SELF_WORKING_DIR=$B/self-4.0; export SELF_WORKING_DIR
	PATH=$B/gnubin:$B/self-4.0/bin/shell:$B/self-4.0/bin/sun4:$PATH; export PATH
	cd $B/self-4.0/vm/sun4/generated
	make lists > $L/self-lists.log 2>&1 || fail "Self lists" $L/self-lists.log
	cd $B/self-4.0/objects/glue/sun4
	make > $L/self-glue.log 2>&1 || fail "the Self glue" $L/self-glue.log
	for g in stat termcap transcendental xlib; do
		[ -f ${g}_glue.o ] || fail "the Self glue" $L/self-glue.log
	done
	cd $B/self-4.0/vm/sun4/optimized
	make > $L/self-vm.log 2>&1 || fail "the Self VM" $L/self-vm.log
	[ -x Self ] || fail "the Self VM" $L/self-vm.log
	cp Self /usr/local/self-4.0/Self.built
	rm -rf $B/self-4.0
fi
ls -l /usr/local/self-4.0/Self.built

rm -rf $B
say "done"
echo "MACHINE BUILD DONE"
