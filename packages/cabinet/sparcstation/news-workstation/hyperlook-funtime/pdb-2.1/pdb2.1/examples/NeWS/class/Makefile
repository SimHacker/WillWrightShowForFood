include ../../../Makefile.pdb

all: array draw

install: all

clean:
	/bin/rm -f *.psh *~

array: array.psh
	cat array.psh | $(PSRUN)

draw: draw.psh
	cat draw.psh | $(PSRUN)
