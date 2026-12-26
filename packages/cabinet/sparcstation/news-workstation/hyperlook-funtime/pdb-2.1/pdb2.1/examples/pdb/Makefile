include ../../Makefile.pdb

run: 	all fibonacci list hilbert sort comp \
	textpos spaces atof sun hexa spiral

all: 	fibonacci.psh list.psh hilbert.psh sort.psh comp.psh\
	textpos.psh spaces.psh atof.psh sun.psh\
	hello.psh sum.psh rect.psh star.psh simple.psh\
	bubble.psh quick.psh complex.psh fib1.psh\
	fib2.psh mem.psh util.psh shell.psh max.psh\
	hexa.psh spiral.psh

install: all

clean:
	/bin/rm -f *.psh *~

fibonacci: fibonacci.psh 
	cat fibonacci.psh | $(PSRUN)

list: list.psh 
	cat list.psh | $(PSRUN)

hilbert: hilbert.psh 
	cat hilbert.psh | $(PSDRAW)

sort: sort.psh 
	cat sort.psh | $(PSRUN)

comp: comp.psh 
	cat comp.psh | $(PSRUN)

textpos: textpos.psh 
	cat textpos.psh | $(PSRUN)

spaces: spaces.psh 
	cat spaces.psh | $(PSRUN)

atof: atof.psh 
	cat atof.psh | $(PSRUN)

sun: sun.psh
	cat sun.psh | $(PSDRAW)

hexa: hexa.psh
	cat hexa.psh | $(PSDRAW)

spiral: spiral.psh
	cat spiral.psh | $(PSDRAW)
