
include ../../../Makefile.pdb

all: colors

install: all

clean:
	/bin/rm -f colors.psh *~

colors: colors.psh
	cat colors.psh | $(PSRUN)
