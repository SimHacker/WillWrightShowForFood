
PDB=/usr/ui/work/pdb2.1/pdb2.1-demo/bin/$(HOSTTYPE)/pdb

spiral.run : spiral.psh
	psh -i < spiral.psh

hexa.run : hexa.psh
	psh -i < hexa.psh

hexa.psh : hexa.pdb
	$(PDB) hexa.pdb

spiral.psh : spiral.pdb
	$(PDB) spiral.pdb
