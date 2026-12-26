include ../../../Makefile.pdb
include ../Makefile.news

CC=cc
CFLAGS=$(CPSINCL)

all : perf

install : all

clean:
	$(RM) perf perf.cps perf.h *.o *~

perf : perf.o
	$(CC) -o perf perf.o $(CPSLIB) -lrpcsvc

perf.c : perf.h

