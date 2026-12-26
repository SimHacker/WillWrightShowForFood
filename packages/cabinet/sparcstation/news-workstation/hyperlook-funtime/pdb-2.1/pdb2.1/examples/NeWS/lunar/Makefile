include ../../../Makefile.pdb
include ../Makefile.news

CC=cc
CFLAGS=$(CPSINCL)

all : lunar

install : all

clean :
	$(RM) lunar lunar.h lunar.cps *.o *~

lunar: lunar.o
	$(CC) lunar.o -o lunar -lcps -lm

lunar.c: lunar.h lunartags.h
	
