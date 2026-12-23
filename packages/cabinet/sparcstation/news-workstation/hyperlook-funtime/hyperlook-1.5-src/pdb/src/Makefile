include ../Makefile.param

PSFILES=vscroll.ps hscroll.ps List.class Text.class Field.class

go: Text.class
	/usr/ui/work/dev/bin/reclass Text

all: $(PSFILES)

install: all
	$(INSTALL) -m 0664 $(PSFILES) $(HLHOME)/src/HyperLook

clean:
	$(RM) $(PSFILES) $(TMPFILES)
