
# "@(#)Makefile 3.3 9/21/90 Arthur van Hoff (Turing Institute)";
# $HNSRC/tools/dvi2ps/Makefile

include ../../Makefile.param

DRAWPSDIR=../drawps
HNHDRFILE=/share/ps/tex.ps

LIBS = -lm -lpixrect
CPPFLAGS = \
	-DFONTAREA=\"$(TEXFONTDIR)\" -DHDRFILE=\"$(HNHDRFILE)\" \
	-DSPOOLFILE=\"$(SPOOLDIR)\"

OBJECTS = dvi2ps.o findfile.o gf.o
PSOBJS = \
	$(DRAWPSDIR)/token.o $(DRAWPSDIR)/ops.o \
	$(DRAWPSDIR)/obj.o $(DRAWPSDIR)/genps.o \
	$(DRAWPSDIR)/newsfile.o $(DRAWPSDIR)/hips.o

all:	dvi2ps

install:	all
	$(INSTALL) dvi2ps $(HNBINDIR)

clean:
	$(RM) dvi2ps $(TMPFILES)

dvi2ps:		$(OBJECTS) $(PSOBJS)
	$(CC) $(CFLAGS) $(LDFLAGS) -o $@ $(OBJECTS) $(PSOBJS) $(LIBS)

$(PSOBJS):
	(cd $(DRAWPSDIR) ; $(MAKE) $(@F))
