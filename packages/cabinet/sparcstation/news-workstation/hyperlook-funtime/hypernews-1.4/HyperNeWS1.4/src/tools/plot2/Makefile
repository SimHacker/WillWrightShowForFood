
# "@(#)Makefile 3.2 9/21/90 Arthur van Hoff (Turing Institute)";
# $HNSRC/tools/plot2

include ../../Makefile.param

all : plot2

install : all
	$(INSTALL) plot2 $(HNBINDIR)

clean :
	$(RM) parsel.h parsey.c plot2 $(TMPFILES)

plot2 : parsey.o draw.o
	$(CC) -o plot2 parsey.o draw.o

draw.o : draw.c
	$(CC) -c draw.c

parsey.o : parsey.c parsel.h
	$(CC) -c parsey.c

parsel.h : parse.l
	lex parse.l
	mv lex.yy.c parsel.h

parsey.c : parse.y
	yacc parse.y
	mv y.tab.c parsey.c
