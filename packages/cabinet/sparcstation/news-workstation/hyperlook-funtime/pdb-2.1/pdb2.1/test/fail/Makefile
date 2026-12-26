include ../../Makefile.pdb

all:
	@echo "NOTE: all tests MUST fail..."
	tar xf tests.tar
	test.fail $(PDB) $(PDBFLAGS)

install: all

clean:
	/bin/rm -f *.pdb *.psh *~
