
# "@(#)Makefile 3.4 10/5/90 Arthur van Hoff (Turing Institute)";
# $HNSRC/Makefile

include ./Makefile.param

SUBDIRS = lib Stacks etc include share client tools

all:
	$(SUBDIRSALL)

install:
	$(INSTALL) -d $(HNHOME)
	$(INSTALL) -d $(HNBINDIR)
	$(SUBDIRSINSTALL)

clean:
	$(RM) .myprompt $(TMPFILES)
	$(SUBDIRSCLEAN)
