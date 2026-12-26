# "%Z%%M% %I% %G% Copyright Tim Niblett 1990";


# Makefile for spread
# You should have OpenWindows 1.0.1
# and the environment vars HNHOME, SUNTYPE, OPENWINHOME set

GDIR    =       ../PS

HNSRC = hn_mmain.c hn_io.c hn_intf.c hn_util.c hn_qlalloc.c

SOURCES =	blocks.c cell.c decompile.c edit.c eval.c expr.c\
		funcs.c hash.c io.c main.c quickfit.c values.c date.c\
		cdisp.c graphics.c 
		
HEADERS =	blocks.h cell.h decompile.h edit.h eval.h expr.h\
		funcs.h hash.h io.h quickfit.h spread.h values.h\
		$(GDIR)/cdisp.h

EXTRAS  = 	lex.l parse.y 


# Installation
INSTALLDIR = $(HOME)/bin/$(SUNTYPE)

# The NeWS libraries
LIBDIRS = -L$(HNHOME)/lib  -ll -lm -lhn
#LIBDIRS = -L$(OPENWINHOME)/lib   -ll -lm -lcps

# Include files (like psio and hypernews.h)
CINCL = -I$(GDIR) -I$(HNHOME)/include -I$(OPENWINHOME)/include

PROGRAM = spread

CC = gcc
LEX = flex -I -L
YACC = bison -l -t
CFLAGS = -g
CPPFLAGS =
LDFLAGS =
LINTFLAGS = 

.SUFFIXES:	.cps

OBJECTS = $(SOURCES:.c=.o) parse.tab.o

.cps.h:	cps < $< > $@

.c.o:
	$(CC) $(CFLAGS) $(CINCL) -c $<


.KEEP_STATE:


all debug: $(PROGRAM)

install:	$(PROGRAM)
	install $(PROGRAM) $(INSTALLDIR)

debug := CFLAGS = -g

$(PROGRAM): $(OBJECTS)
	$(CC) -o $@ $(OBJECTS) $(LIBDIRS)


# Comment in these lines if you have FLEX and BISON
lex.yy.c:	lex.l
		$(LEX) lex.l

parse.tab.c:	lex.yy.c parse.y
	$(YACC) parse.y

wc:	
	wc $(SOURCES) $(HEADERS) $(EXTRAS)
clean:	
# 	Comment in if you've flex & bison
	/bin/rm -f $(OBJECTS) lex.yy.c parse.tab.c
	/bin/rm -f $(OBJECTS) 

print:
	tgrind -lc $(SOURCES) $(HEADERS) $(EXTRAS) > source.tex
	tex source
	dvipage source

tags:	$(SOURCES) $(HEADERS) $(EXTRAS)
	etags $(SOURCES) $(HEADERS) $(EXTRAS)

web:	eval.c
	tex eval.c


