include ../../../Makefile.pdb

all: debug melt rot

install: all

clean:
	/bin/rm -f *.psh *~

debug: db.psh debug.psh
	cat db.psh debug.psh | $(PSRUN)

debug.psh : debug.pdb
	$(PDB) -g debug.pdb

db.psh : db.pdb
	$(PDB) db.pdb

melt: melt.psh
	cat melt.psh | $(PSRUN)

rot: rot.psh
	cat rot.psh | $(PSRUN)
