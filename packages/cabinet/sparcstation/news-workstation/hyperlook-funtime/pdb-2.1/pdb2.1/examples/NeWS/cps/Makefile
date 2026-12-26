include ../../../Makefile.pdb
include ../Makefile.news	

CC=cc
CFLAGS=$(CPSINCL)

all : exam

install : all

clean:
	$(RM) exam exam.cps exam.h *.o *~

exam : exam.o
	$(CC) -o exam exam.o $(CPSLIB)

exam.c : exam.h

