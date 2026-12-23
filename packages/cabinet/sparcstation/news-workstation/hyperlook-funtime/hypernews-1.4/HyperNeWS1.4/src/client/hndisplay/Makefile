# "@(#)Makefile 3.2 9/21/90 Arthur van Hoff (Turing Institute)";
# $HNSRC/client/hndisplay/Makefile

include ../../Makefile.param

OBJS = hash.o hnutils.o inter.o last.o readfile.o rk.o
CFLAGS += $(HNINCL) -DSUN -D$(MACHINE)
STACKDIR = $(HNHOME)/Stacks/Misc

all: hndisplay
	
install: all
	$(INSTALL) hndisplay $(HNBINDIR)
	$(INSTALL) -m 444 *.stack $(STACKDIR)

clean:
	$(RM) hndisplay $(TMPFILES)

hndisplay: $(OBJS)
	$(CC) -o hndisplay $(OBJS) $(HNLIB)
