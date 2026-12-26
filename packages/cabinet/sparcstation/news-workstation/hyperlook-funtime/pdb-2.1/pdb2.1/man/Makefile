include ../Makefile.pdb

VERB = ((echo "{\small \begin{verbatim}" ; cat $< ; echo "\end{verbatim}}") | unexpand | expand)
VERBS = ((echo "{\footnotesize \begin{verbatim}" ; cat $< ; echo "\end{verbatim}}") | unexpand | expand)

RSRCFILE=../lib/pdb.rsrc
PDBTEXFILES= keywords.tex operators.tex \
	hello.pdb.tex hello.psh.tex \
	fib1.pdb.tex fib1.psh.tex fib2.pdb.tex fib2.psh.tex\
	sum.pdb.tex sum.psh.tex rect.pdb.tex rect.psh.tex\
	star.pdb.tex star.psh.tex simple.pdb.tex simple.psh.tex\
	mem.pdb.tex mem.psh.tex bubble.pdb.tex bubble.psh.tex\
	quick.pdb.tex quick.psh.tex stdpdb.h.tex postscript.h.tex\
	graphics.h.tex news.h.tex errors.tex warnings.tex\
	shell.pdb.tex shell.psh.tex
CPSTEXFILES= cps.h.tex examtags.h.tex exam.CPS.tex exam.c.tex\
     	lunartags.h.tex lunar.CPS.tex lunar.c.tex
TNTTEXFILES=wire_demo.c.tex wire_demo_cps.CPS.tex \
	array.pdb.tex array.psh.tex\
	draw.pdb.tex draw.psh.tex\
	colors.pdb.tex buttons.pdb.tex basewindow.pdb.tex vgauge.pdb.tex

all: pdb.ps cps.ps tnt.ps

install: all

clean:
	/bin/rm -f *.spell *.dvi *.log *.aux *.toc
	/bin/rm -f $(TNTTEXFILES) $(CPSTEXFILES) $(PDBTEXFILES) *.psh *~

pdb.dvi: pdb.tex $(PDBTEXFILES)
	expand pdb.tex > /tmp/pdb.tex && /bin/mv /tmp/pdb.tex pdb.tex
	latex pdb.tex
	latex pdb.tex

pdb.ps: pdb.dvi
	dvips pdb.dvi -o pdb.ps

show.pdb:
	pageview pdb.ps&

pdb.spell: pdb.tex
	detex pdb.tex | spell > pdb.spell

cps.dvi: cps.tex $(CPSTEXFILES)
	expand cps.tex > /tmp/cps.tex && /bin/mv /tmp/cps.tex cps.tex
	latex cps.tex
	latex cps.tex

cps.ps: cps.dvi
	dvips cps.dvi -o cps.ps

show.cps:
	pageview cps.ps&

cps.spell: cps.tex
	detex cps.tex | spell > cps.spell

tnt.dvi: tnt.tex $(TNTTEXFILES)
	expand tnt.tex > /tmp/tnt.tex && /bin/mv /tmp/tnt.tex tnt.tex
	latex tnt.tex
	latex tnt.tex

tnt.ps: tnt.dvi
	dvips tnt.dvi -o tnt.ps

show.tnt:
	pageview tnt.ps&

tnt.spell: tnt.tex
	detex tnt.tex | spell > tnt.spell

keywords.tex: ../pdb-comp/input/scan.l
	grep KEY ../pdb-comp/input/scan.l |\
	sed -e "s/^...//" -e "s/	.*$$//" -e "s/^/\\\\verb$$/" -e "s/$$/$$,/" > keywords.tex

operators.tex: ../pdb-comp/input/scan.l
	grep OPP ../pdb-comp/input/scan.l |\
	sed -e "s/^...//" -e "s/	.*$$//" -e "s/\\\\//g" -e "s/^/\\\\verb$$/" -e "s/$$/$$,/" > operators.tex

hello.pdb.tex: ../examples/pdb/hello.pdb
	$(VERB) < ../examples/pdb/hello.pdb > hello.pdb.tex
hello.psh.tex: ../examples/pdb/hello.psh
	$(VERB) < ../examples/pdb/hello.psh > hello.psh.tex

fib1.pdb.tex: ../examples/pdb/fib1.pdb
	$(VERB) < ../examples/pdb/fib1.pdb > fib1.pdb.tex
fib1.psh.tex: ../examples/pdb/fib1.psh
	$(VERB) < ../examples/pdb/fib1.psh > fib1.psh.tex

fib2.pdb.tex: ../examples/pdb/fib2.pdb
	$(VERB) < ../examples/pdb/fib2.pdb > fib2.pdb.tex
fib2.psh.tex: ../examples/pdb/fib2.psh
	$(VERB) < ../examples/pdb/fib2.psh > fib2.psh.tex

sum.pdb.tex: ../examples/pdb/sum.pdb
	$(VERB) < ../examples/pdb/sum.pdb > sum.pdb.tex
sum.psh.tex: ../examples/pdb/sum.psh
	$(VERB) < ../examples/pdb/sum.psh > sum.psh.tex

rect.pdb.tex: ../examples/pdb/rect.pdb
	$(VERB) < ../examples/pdb/rect.pdb > rect.pdb.tex
rect.psh.tex: ../examples/pdb/rect.psh
	$(VERB) < ../examples/pdb/rect.psh > rect.psh.tex

star.pdb.tex: ../examples/pdb/star.pdb
	$(VERB) < ../examples/pdb/star.pdb > star.pdb.tex
star.psh.tex: ../examples/pdb/star.psh
	$(VERB) < ../examples/pdb/star.psh > star.psh.tex

simple.pdb.tex: ../examples/pdb/simple.pdb
	$(VERB) < ../examples/pdb/simple.pdb > simple.pdb.tex
simple.psh.tex: ../examples/pdb/simple.psh
	$(VERB) < ../examples/pdb/simple.psh > simple.psh.tex

mem.pdb.tex: ../examples/pdb/mem.pdb
	$(VERB) < ../examples/pdb/mem.pdb > mem.pdb.tex
mem.psh.tex: ../examples/pdb/mem.psh
	$(VERB) < ../examples/pdb/mem.psh > mem.psh.tex

bubble.pdb.tex: ../examples/pdb/bubble.pdb
	$(VERB) < ../examples/pdb/bubble.pdb > bubble.pdb.tex
bubble.psh.tex: ../examples/pdb/bubble.psh
	$(VERB) < ../examples/pdb/bubble.psh > bubble.psh.tex

shell.pdb.tex: ../examples/pdb/shell.pdb
	$(VERB) < ../examples/pdb/shell.pdb > shell.pdb.tex
shell.psh.tex: ../examples/pdb/shell.psh
	$(VERB) < ../examples/pdb/shell.psh > shell.psh.tex

quick.pdb.tex: ../examples/pdb/quick.pdb
	$(VERB) < ../examples/pdb/quick.pdb > quick.pdb.tex
quick.psh.tex: ../examples/pdb/quick.psh
	$(VERB) < ../examples/pdb/quick.psh > quick.psh.tex

array.pdb.tex: ../examples/NeWS/class/array.pdb
	$(VERB) < ../examples/NeWS/class/array.pdb > array.pdb.tex
array.psh.tex: ../examples/NeWS/class/array.psh
	$(VERB) < ../examples/NeWS/class/array.psh > array.psh.tex

draw.pdb.tex: ../examples/NeWS/class/draw.pdb
	$(VERB) < ../examples/NeWS/class/draw.pdb > draw.pdb.tex
draw.psh.tex: ../examples/NeWS/class/draw.psh
	$(VERB) < ../examples/NeWS/class/draw.psh > draw.psh.tex

stdpdb.h.tex: ../include/pdb/stdpdb.h
	$(VERBS) < ../include/pdb/stdpdb.h > stdpdb.h.tex

postscript.h.tex: ../include/pdb/postscript.h
	$(VERBS) < ../include/pdb/postscript.h > postscript.h.tex

graphics.h.tex: ../include/pdb/graphics.h
	$(VERBS) < ../include/pdb/graphics.h > graphics.h.tex

news.h.tex: ../include/pdb/news.h
	$(VERBS) < ../include/pdb/news.h > news.h.tex

cps.h.tex: ../include/pdb/cps.h
	$(VERBS) < ../include/pdb/cps.h > cps.h.tex

examtags.h.tex: ../examples/NeWS/cps/examtags.h
	$(VERBS) < ../examples/NeWS/cps/examtags.h > examtags.h.tex

exam.CPS.tex: ../examples/NeWS/cps/exam.CPS
	$(VERBS) < ../examples/NeWS/cps/exam.CPS > exam.CPS.tex

exam.c.tex: ../examples/NeWS/cps/exam.c
	$(VERBS) < ../examples/NeWS/cps/exam.c > exam.c.tex

lunartags.h.tex: ../examples/NeWS/lunar/lunartags.h
	$(VERBS) < ../examples/NeWS/lunar/lunartags.h > lunartags.h.tex

lunar.CPS.tex: ../examples/NeWS/lunar/lunar.CPS
	$(VERBS) < ../examples/NeWS/lunar/lunar.CPS > lunar.CPS.tex

lunar.c.tex: ../examples/NeWS/lunar/lunar.c
	$(VERBS) < ../examples/NeWS/lunar/lunar.c > lunar.c.tex

wire_demo.c.tex: ../examples/NeWS/wire_demo/wire_demo.c
	$(VERBS) < ../examples/NeWS/wire_demo/wire_demo.c > wire_demo.c.tex
wire_demo_cps.CPS.tex: ../examples/NeWS/wire_demo/wire_demo_cps.CPS
	$(VERBS) < ../examples/NeWS/wire_demo/wire_demo_cps.CPS > wire_demo_cps.CPS.tex

colors.pdb.tex: ../examples/NeWS/colors/colors.pdb
	$(VERBS) < ../examples/NeWS/colors/colors.pdb > colors.pdb.tex

vgauge.pdb.tex: ../examples/NeWS/demo/vgauge.pdb
	$(VERBS) < ../examples/NeWS/demo/vgauge.pdb > vgauge.pdb.tex
basewindow.pdb.tex: ../examples/NeWS/demo/basewindow.pdb
	$(VERBS) < ../examples/NeWS/demo/basewindow.pdb > basewindow.pdb.tex
buttons.pdb.tex: ../examples/NeWS/demo/buttons.pdb
	$(VERBS) < ../examples/NeWS/demo/buttons.pdb > buttons.pdb.tex

errors.tex: $(RSRCFILE)
	grep "^error: " $(RSRCFILE) | sed -e "s/^error: //" -e "/^$$/d" | sort -u |\
	sed -e "s/%s/{\\\\it arg}/g" -e "s/%[dgf]/{\\\\it num}/g" -e "s/$$/\\\\\\\\/" > errors.tex

warnings.tex: $(RSRCFILE)
	grep "^warning: " $(RSRCFILE) | sed -e "s/^warning: //" -e "/^$$/d" | sort -u |\
	sed -e "s/%s/{\\\\it arg}/g" -e "s/%[dgf]/{\\\\it num}/g" -e "s/$$/\\\\\\\\/" > warnings.tex
