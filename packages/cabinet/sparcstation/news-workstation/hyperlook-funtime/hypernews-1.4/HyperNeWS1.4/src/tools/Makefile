
# "@(#)Makefile 3.3 9/21/90 Arthur van Hoff (Turing Institute)";
# $HNSRC/tools/Makefile

include ../Makefile.param

SUBDIRS = drawps plot2

all:
	$(SUBDIRSALL)
	@ if [ "$(TEXFONTDIR)" != "" ]; then \
		echo "Making subdirectory dvi2ps" ; \
		cd dvi2ps ; $(MAKE) all ; \
	fi

install:
	$(SUBDIRSINSTALL)
	@ if [ "$(TEXFONTDIR)" != "" ]; then \
		echo "Installing subdirectory dvi2ps" ; \
		cd dvi2ps ; $(MAKE) install ; \
	fi

clean:
	$(SUBDIRSCLEAN)
	@ if [ "$(TEXFONTDIR)" != "" ]; then \
		echo "Cleaning subdirectory dvi2ps" ; \
		cd dvi2ps ; $(MAKE) clean ; \
	fi
