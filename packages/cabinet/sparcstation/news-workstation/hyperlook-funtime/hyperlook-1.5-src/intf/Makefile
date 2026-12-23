include ../Makefile.param

OBJS = main.o io.o intf.o util.o

CFLAGS = -O

all: libhl.a

install: all
	# Run ranlib right before installing or else the linker barfs
	$(RANLIB) libhl.a ; $(INSTALL) libhl.a $(HLLIBDIR)

clean :
	$(RM) libhl.a hlps.h $(TMPFILES)

libhl.a: hlps.h $(OBJS)
	# This is necessary to append the cps and wire archives together,
	# then append the HyperLook libraries on the end.
	# Are we living twenty years in the past yet? Copyleft 1972 FSF
	$(CP) $(OPENWINHOME)/lib/libcps.a libhl.a
	$(RM) -r tmp ; $(MKDIR) tmp ; $(CD) tmp ; \
		$(AR) x $(OPENWINHOME)/lib/libwire.a ; \
		$(AR) q ../libhl.a *.o
	$(RM) -r tmp
	$(AR) q libhl.a $(OBJS)
