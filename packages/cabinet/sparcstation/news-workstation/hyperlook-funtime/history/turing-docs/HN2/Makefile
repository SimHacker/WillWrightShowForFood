TO = arthur

send-hn:	hn.tar.Z
	uuencode hn.tar.Z hn.tar.Z > hn.uu
	split -720 hn.uu hn
send-PDB:	PDB.tar.Z 
	uuencode PDB.tar.Z PDB.tar.Z > PDB.uu
	split -700 PDB.uu PDB
mail-PDB:	PDBaa PDBab PDBac PDBad
	elm -s "PDBaa" $(TO) < PDBaa
	elm -s "PDBab" $(TO) < PDBab
	elm -s "PDBac" $(TO) < PDBac
	elm -s "PDBad" $(TO) < PDBad
mail-hn:	hnaa hnab hnac hnad hnae hnaf
	elm -s "hnaa" $(TO) < hnaa
	elm -s "hnab" $(TO) < hnab
	elm -s "hnac" $(TO) < hnac
	elm -s "hnad" $(TO) < hnad
	elm -s "hnae" $(TO) < hnae
	elm -s "hnaf" $(TO) < hnaf

PDB.tar.Z:	PdB
	tar cvf PDB.tar PdB
	compress PDB.tar

hn.tar.Z:	hn
	tar cvf hn.tar hn
	compress hn.tar

clean:
	-/bin/rm -f hnaa hnab hnac hnad hnae hnaf PDBaa PDBab PDBac PDBad
	-/bin/rm -f PDB.uu hn.uu
	-/bin/rm -f PDB.tar.Z  hn.tar.Z
