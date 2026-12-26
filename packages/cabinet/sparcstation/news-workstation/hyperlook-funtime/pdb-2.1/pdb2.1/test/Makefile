
include ../Makefile.pdb

all: test1 test2 test3 test4 FAIL

install: all

clean:
	/bin/rm -f *.psh *~
	cd fail ; make clean

test1: test1.psh testutil.psh
	cat test1.psh testutil.psh | $(PSRUN)

test2: test2.psh testutil.psh
	cat test2.psh testutil.psh | $(PSRUN)

test3: test3.psh testutil.psh
	cat test3.psh testutil.psh | $(PSRUN)

test4: test4.psh testutil.psh
	cat test4.psh testutil.psh | $(PSRUN)

FAIL:
	cd fail ; make
