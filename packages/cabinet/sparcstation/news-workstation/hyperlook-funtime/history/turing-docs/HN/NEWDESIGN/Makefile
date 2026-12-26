# Make the HN2.0 design doc
DRAWINGS = clone.draw hypernews-menu.draw parentscope.draw \
	commandwindow.draw implementor.draw properties.draw\
	connection.draw instance.draw share.draw\
	editcontext2.draw message.draw\
	groupclass.draw objectwarehouse2.draw
 
FILES= client.tex draw.tex goals.tex kernel.tex main.tex ui.tex\
	summary.tex api.tex oldrawapi.tex class.tex gloss.tex\
	struct.tex
XTRA= picdef.tex inman.sty


main.dvi:	$(FILES) $(DRAWINGS)
	latex main.tex 
	latex main.tex 

main.ps:	main.dvi $(DRAWINGS)
	dvips -o main.ps main.dvi

main.print:	main.dvi
	dvips -f < main.dvi | pageview -

main.show:	main.ps
	pageview main.ps&

pdb.dvi:	pdb.tex
	latex pdb.tex

pdb.ps:	pdb.dvi
	dvips -o pdb.ps pdb

pdb.show:	pdb.ps
	pageview pdb.ps&

pack:	$(FILES) $(DRAWINGS)
	tar cvhf PACK.tar $(DRAWINGS) $(FILES) $(XTRA) Makefile
	compress PACK.tar
	uuencode PACK.tar.Z PACK.tar.Z > PACK.tar.Z.uue
	/bin/rm PACK.tar.Z
	mv PACK.tar.Z.uue PACK.uue

send:	main.ps
	compress main.ps
	uuencode main.ps.Z main.ps.Z > main.uue
	split -700 main.uue part
	/bin/rm main.ps.Z main.uue

clean:	
	texclean
	-/bin/rm *.uue
	-/bin/rm main.ps
	-/bin/rm *.Z
	-/bin/rm part*

