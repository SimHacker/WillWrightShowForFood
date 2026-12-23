
# "@(#)Makefile 3.3 9/21/90 Arthur van Hoff (Turing Institute)";
# $HNSRC/lib/intf/Makefile

include ../../Makefile.param

OBJS = main.o io.o intf.o util.o qlalloc.o
CINCL = $(CPSINCL) $(HNINCL)

all: libhn.a

install: all
	$(INSTALL) libhn.a $(HNLIBDIR)

clean :
	$(RM) libhn.a hnps.h $(TMPFILES)

libhn.a: hnps.h $(OBJS)
	cp $(OPENWINHOME)/lib/libcps.a libhn.a
	ar cr libhn.a $(OBJS)
	ranlib libhn.a
