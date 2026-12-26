
include ./Makefile.param
include ./Makefile.$(HOSTTYPE)

all: pdb 
	cd pdb-cpp ; make all
	cd pdb-comp ; make all
	cd pdb-opt ; make all
	cd pdb ; make all

install: pdb
	cd pdb-cpp ; make install
	cd pdb-comp ; make install
	cd pdb-opt ; make install
	cd pdb ; make install

clean:
	make -f Makefile.release clean
	cd util ; make clean
	cd pdb-cpp ; make clean
	cd pdb-comp ; make clean
	cd pdb-opt ; make clean
	cd pdb ; make clean
	$(RM) *.tar $(TMPFILES)
	$(RM) `find . -name ".make.*" -print`
	$(RM) `find . -name ".*nse_depinfo*" -print`
	$(RM) `find . -name "*~" -print`
	-$(STRIP) $(PDBBIN)/pdb-comp
	-$(STRIP) $(PDBBIN)/pdb-opt

release: release.sun4 release.rs6000

release.sun4:
	tar cvhf pdb2.1.1-sun4.tar pdb2.1.1-sun4
	compress pdb2.1.1.sun4.tar

release.rs6000:
	tar cvhf pdb2.1.1-rs6000.tar pdb2.1.1-rs6000
	compress pdb2.1.1-rs6000.tar

clean.all: clean
	$(RM) bin/*/* man/*.ps *.Z
