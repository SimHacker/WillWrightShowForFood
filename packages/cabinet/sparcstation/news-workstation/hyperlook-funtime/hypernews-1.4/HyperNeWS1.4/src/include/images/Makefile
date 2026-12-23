
# "@(#)Makefile 3.2 9/21/90 Arthur van Hoff (Turing Institute)";
# $HNSRC/include/images/Makefile

include ../../Makefile.param

OWBINDIR = $(OPENWINHOME)/bin

all : 
	ls *.curs > tmp.list
	$(OWBINDIR)/mkiconfont tmp.list $(CURSORFONT) > $(CURSORFONT)12.afb
	$(OWBINDIR)/dumpfont -d "." $(CURSORFONT)12.afb
	$(OWBINDIR)/bldfamily $(NCURSORFONT)

install : all
	$(INSTALL) -d $(HNFONTDIR)
	$(INSTALL) -m 444 Hp* $(HNFONTDIR)

clean :
	$(RM) *.fb *.ff tmp.list $(CURSORFONT)12.afb \
		Synonyms.list $(TMPFILES)
