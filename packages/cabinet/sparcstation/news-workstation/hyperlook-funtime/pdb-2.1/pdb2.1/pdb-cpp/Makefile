include ../Makefile.param
include ../Makefile.$(HOSTTYPE)

all: pdb-cpp

install: all
	$(INSTALL) pdb-cpp $(PDBBIN)/pdb-cpp

clean:
	$(RM) pdb-cpp $(TMPFILES)

pdb-cpp: $(PDBCPP)
	echo "#!/bin/sh" > pdb-cpp
	echo "$(PDBCPP) \$$*" >> pdb-cpp
	chmod +x pdb-cpp

