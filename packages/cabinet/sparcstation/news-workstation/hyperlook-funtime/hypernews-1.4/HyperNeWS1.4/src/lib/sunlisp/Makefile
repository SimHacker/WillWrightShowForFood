# "@(#)Makefile 3.1 3/19/90 Arthur van Hoff (Turing Institute)";
# $HNSRC/lib/sunlisp/Makefile

include ../../Makefile.param

OBJS = interface-$(MACHINE).o
CINCL=$(HNINCL)

all: $(OBJS) ../intf/libhn.a

install : all

clean :
	$(RM) $(TMPFILES)

../intf/libhn.a: FORCE
	(cd ../intf ; $(MAKE) libhn.a)

interface-$(MACHINE).o	: interface.o
	cp interface.o interface-$(MACHINE).o
	
FORCE:
