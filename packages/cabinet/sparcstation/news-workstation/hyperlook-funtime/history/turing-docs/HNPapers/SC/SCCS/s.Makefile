h59296
s 00000/00000/00092
d D 1.4 91/06/12 19:40:11 tim 4 3
c Graphical version w/ multiple sheets and vars
e
s 00006/00007/00086
d D 1.3 91/06/03 12:12:15 tim 3 2
c Graphical working version w/ references
e
s 00021/00007/00072
d D 1.2 91/05/14 23:30:29 tim 2 1
c First graphics version
e
s 00079/00000/00000
d D 1.1 91/05/12 12:20:59 tim 1 0
c date and time created 91/05/12 12:20:59 by tim
e
u
U
f e 0
t
T
I 1
# "%Z%%M% %I% %G% Copyright Tim Niblett 1990";


# Makefile for spread
# You should have OpenWindows 1.0.1
# and the environment vars HNHOME, SUNTYPE, OPENWINHOME set

I 2
GDIR    =       ../PS

HNSRC = hn_mmain.c hn_io.c hn_intf.c hn_util.c hn_qlalloc.c

E 2
SOURCES =	blocks.c cell.c decompile.c edit.c eval.c expr.c\
D 2
		funcs.c hash.c io.c main.c quickfit.c values.c date.c
E 2
I 2
		funcs.c hash.c io.c main.c quickfit.c values.c date.c\
D 3
		cdisp.c graphics.c $(HNSRC)
E 2

I 2

E 3
I 3
		cdisp.c graphics.c 
		
E 3
E 2
HEADERS =	blocks.h cell.h decompile.h edit.h eval.h expr.h\
D 2
		funcs.h hash.h io.h quickfit.h spread.h values.h
E 2
I 2
		funcs.h hash.h io.h quickfit.h spread.h values.h\
		$(GDIR)/cdisp.h
E 2

EXTRAS  = 	lex.l parse.y 

I 2

E 2
# Installation
INSTALLDIR = $(HOME)/bin/$(SUNTYPE)

# The NeWS libraries
D 2
LIBDIRS = -ll -lm
E 2
I 2
D 3
#LIBDIRS = -L$(HNHOME)/lib  -ll -lm -lhn
LIBDIRS = -L$(OPENWINHOME)/lib   -ll -lm -lcps
E 3
I 3
LIBDIRS = -L$(HNHOME)/lib  -ll -lm -lhn
#LIBDIRS = -L$(OPENWINHOME)/lib   -ll -lm -lcps
E 3
E 2

# Include files (like psio and hypernews.h)
D 2
CINCL = 
E 2
I 2
CINCL = -I$(GDIR) -I$(HNHOME)/include -I$(OPENWINHOME)/include
E 2

PROGRAM = spread

CC = gcc
LEX = flex -I -L
YACC = bison -l -t
D 2
CFLAGS = -g 
E 2
I 2
D 3
CFLAGS = -g -DGRAPHICS
E 3
I 3
CFLAGS = -g
E 3
E 2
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
D 2
	$(CC) -o $@ $(OBJECTS) $(LIBDIRS) -lm
E 2
I 2
	$(CC) -o $@ $(OBJECTS) $(LIBDIRS)
E 2


# Comment in these lines if you have FLEX and BISON
lex.yy.c:	lex.l
		$(LEX) lex.l

parse.tab.c:	lex.yy.c parse.y
	$(YACC) parse.y

wc:	
D 3
	wc $(SOURCES) $(HEADERS) $(EXTRAS)
E 3
I 3
	wc $(SSOURCES) $(HEADERS) $(EXTRAS)
E 3
clean:	
# 	Comment in if you've flex & bison
	/bin/rm -f $(OBJECTS) lex.yy.c parse.tab.c
	/bin/rm -f $(OBJECTS) 

print:
D 2
	tgrind -lm $(SOURCES) $(HEADERS) $(EXTRAS) > source.tex
E 2
I 2
	tgrind -lc $(SOURCES) $(HEADERS) $(EXTRAS) > source.tex
E 2
	tex source
	dvipage source

tags:	$(SOURCES) $(HEADERS) $(EXTRAS)
	etags $(SOURCES) $(HEADERS) $(EXTRAS)
I 2

web:	eval.c
	tex eval.c


E 2
E 1
