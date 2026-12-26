
# "%Z%%M% %I% %G% (copyright TheTuring Institute 1989)";


TOLK = /users/newsdev/tolk2.0/tolk
DVIPAGE = dvipage -x 1 -y 0.1
SOURCEDIR = ../Sources
RULESDIR = ../Rules

DTD = $(RULESDIR)/latex.dtd
TEXRULES = $(RULESDIR)/latex.r
HNRULES = $(RULESDIR)/hyper.r
HNSTYLE = $(RULESDIR)/hindsty

CONVIDX = $(RULESDIR)/convidx

SOURCEFILE = $(SOURCEDIR)/goodnews.sgml
USOURCEFILE = $(SOURCEDIR)/user-guide.sgml
CSOURCEFILE = $(SOURCEDIR)/c-intf.sgml
GSOURCEFILE = $(SOURCEDIR)/gnman.sgml

RM = /bin/rm -f

goodnews.tex:	$(SOURCEFILE) $(TEXRULES) $(DTD)
	$(TOLK) $(SOURCEFILE)  -f tex -r $(TEXRULES) -d $(DTD)
	mv $(SOURCEFILE).TEX goodnews.tex
	chmod g+w goodnews.tex
	$(RM) $(SOURCEFILE).aux
	latex goodnews
	makeindex goodnews
	latex goodnews
	latex goodnews
gnman.tex:	$(GSOURCEFILE) $(TEXRULES) $(DTD)
	$(TOLK) $(GSOURCEFILE)  -f tex -r $(TEXRULES) -d $(DTD)
	mv $(GSOURCEFILE).TEX gnman.tex
	chmod g+w gnman.tex
	$(RM) $(SOURCEFILE).aux
	latex gnman
	makeindex gnman
	latex gnman
	latex gnman

user-guide.tex:	$(USOURCEFILE) $(TEXRULES) $(DTD)
	$(TOLK) $(USOURCEFILE)  -f tex -r $(TEXRULES) -d $(DTD)
	mv $(USOURCEFILE).TEX user-guide.tex
	chmod g+w user-guide.tex
	$(RM) $(SOURCEFILE).aux
	latex user-guide
	makeindex user-guide
	latex user-guide
	latex user-guide

goodnews.text:	$(SOURCEFILE) $(TEXRULES) $(DTD)
	$(TOLK) $(SOURCEFILE) -f text -r $(TEXRULES) -d $(DTD)
	$(TOLK) $(SOURCEFILE) -f text -r $(TEXRULES) -d $(DTD)
	mv $(SOURCEFILE).TEXT goodnews.text

goodnews.hn:	$(SOURCEFILE) $(HNRULES) $(DTD)
	$(TOLK) $(SOURCEFILE) -f hn -r $(HNRULES) -d $(DTD)
	$(TOLK) $(SOURCEFILE) -f hn -r $(HNRULES) -d $(DTD)
	mv $(SOURCEFILE).index hgoodnews.idx
	makeindex -s $(HNSTYLE) hgoodnews
	$(CONVIDX) < hgoodnews.ind > hgoodnews.hind
	cat $(SOURCEFILE).HN hgoodnews.hind > goodnews.hn
gnman.hn:	$(GSOURCEFILE) $(HNRULES) $(DTD)
	$(TOLK) $(GSOURCEFILE) -f hn -r $(HNRULES) -d $(DTD)
	$(TOLK) $(GSOURCEFILE) -f hn -r $(HNRULES) -d $(DTD)
	mv $(GSOURCEFILE).index hgnman.idx
	makeindex -s $(HNSTYLE) hgnman
	$(CONVIDX) < hgnman.ind > hgnman.hind
	cat $(GSOURCEFILE).HN hgnman.hind > gnman.hn

user-guide.hn:	$(USOURCEFILE) $(HNRULES) $(DTD)
	$(TOLK) $(USOURCEFILE) -f hn -r $(HNRULES) -d $(DTD)
	$(TOLK) $(USOURCEFILE) -f hn -r $(HNRULES) -d $(DTD)
	mv $(USOURCEFILE).index user-guide.idx
	makeindex -s $(HNSTYLE) user-guide
	$(CONVIDX) < user-guide.ind > user-guide.hind
	cat $(USOURCEFILE).HN user-guide.hind > user-guide.hn


clean:	FRC
	-/bin/rm -f  *.log *.aux *.idx *.ilg *.ind *.HN *.hind *.lof *.toc

FRC:
