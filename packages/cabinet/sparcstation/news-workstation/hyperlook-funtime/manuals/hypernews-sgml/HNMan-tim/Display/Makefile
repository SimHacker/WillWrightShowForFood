# Copyright (c) The Turing Institute 1989 */

# "%Z%%M% %I% %G% Tim Niblett (Turing Institute)";

# Makefile for filer stack with Arthur's stuff in it

HEADERS =	mactype.h hash.h hnutils.h readfile.h rk.h last.h

SOURCES = readfile.c  hash.c hnutils.c inter.c rk.c last.c

# NeWS info
HNLIBDIR = $(HNHOME)/bin-$(SUNTYPE)-xnews

# The NeWS libraries
LIBDIRS = -L$(NEWSHOME)/lib -L$(HNLIBDIR) -lcps -lhn

# Include files (like psio and hypernews.h)
INCDIRS = -I$(NEWSHOME)/include -I$(HNHOME)/intf

PROGRAM = hndisplay

MACTYPE = SUN
CC = gcc
CFLAGS = -g 
CPPFLAGS = -D$(MACTYPE)
LDFLAGS =
LINTFLAGS = -Dlint

.SUFFIXES:	.cps

OBJECTS = $(SOURCES:.c=.o)
LINTFILES = $(SOURCES:.c=.ln)


.cps.h:	cps < $< > $@

.c.o:
	$(COMPILE.c) $(OUTPUT_OPTION) $< $(INCDIRS)
.c.ln:
	$(LINT.c) $(OUTPUT_OPTIONS) -i $< $(INCDIRS)

.KEEP_STATE:

all debug: $(PROGRAM)

debug := CFLAGS = -g

$(PROGRAM): $(OBJECTS)
	$(LINK.c) -o $@ $(OBJECTS) $(LIBDIRS)
	cp $@ /users/tim/bin/sun4/

saber_src:	$(SOURCES) 
	#load $(CPPFLAGS) $(CFLAGS) $(SOURCES) $(INCDIRS) $(LIBDIRS)

lint:	$(LINTFILES)

clean:
	rm -f $(OBJECTS) $(LINTFILES) *.tex *.log *.aux *.dvi

print:
	/usr/local/enscript $(SOURCES) $(HEADERS)

tgrind:
	tgrind -f $(SOURCES) $(HEADERS) > $(PROGRAM).tex
	tex $(PROGRAM).tex
	dvipage -x 1 -y 0.1 $(PROGRAM).dvi
