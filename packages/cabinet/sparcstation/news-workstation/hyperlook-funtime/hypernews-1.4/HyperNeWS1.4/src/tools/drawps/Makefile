
# "@(#)Makefile 3.3 9/21/90 Arthur van Hoff (Turing Institute)";
# $HNSRC/tools/drawps

include ../../Makefile.param

LIBS = -lm -lpixrect
CPPFLAGS = \
	-DINITFILE=\"/share/ps/lib.ps\" \
	-DDRAWLIB=\"/share/ps/drawlib.ps\"\
	-DERRLIB=\"/share/ps/errlib.ps\"

OBJECTS = drawps.o genps.o obj.o token.o ops.o newsfile.o hips.o

all:	 drawps 

install:	all
	$(INSTALL) drawps $(HNBINDIR)

clean:
	$(RM) $(OBJECTS) token.c drawps $(TMPFILES)

drawps:		$(OBJECTS)
	$(CC) $(CFLAGS) $(CPPFLAGS) -o drawps $(OBJECTS) $(LIBS)
