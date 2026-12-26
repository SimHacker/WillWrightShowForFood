include ../../../Makefile.pdb
include ../Makefile.news

CFLAGS=
CC=cc
CINCL=$(WIREINCL)

all: wire_demo

install: all

clean:
	$(RM) wire_demo wire_demo_cps.h wire_demo_cps.cps $(TMPFILES)

wire_demo: wire_demo.o
	$(CC) -o wire_demo wire_demo.o $(WIRELIB)

wire_demo.o: wire_demo_cps.h wire_demo.c
