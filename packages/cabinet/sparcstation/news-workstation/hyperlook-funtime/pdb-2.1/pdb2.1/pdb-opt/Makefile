include ../Makefile.param
include ../Makefile.$(HOSTTYPE)

OBJ=		scan.o new.o cmp.o del.o out.o op.o cpy.o exec.o
UTIL=		util/qlalloc.o util/name.o util/rsrc.o util/error.o

all: pdb-opt

install: all
	$(INSTALL) -s pdb-opt $(PDBBIN)/pdb-opt

clean:
	$(RM) pdb-opt test.in test.out scan.c main.o $(OBJ) $(TMPFILES)

pdb-opt: main.o $(UTIL) $(OBJ)
	$(CC) -o pdb-opt main.o $(LDFLAGS) $(UTIL) $(OBJ)

scan.c: scan.l
	$(LEX) scan.l
	@$(MV) lex.yy.c scan.c

scan.o: scan.c
	$(CC) $(INCL) $(DFLAGS) -c scan.c

test: test.out
	@echo results in test.out

test.out: pdb-opt test.in
	pdb-opt test.in -o test.out

test.in: op.c
	grep "/\*\*[^\*]" op.c | sed -e "s/^.*\/\*\*//" -e "s/^.*--/& &/" -e "s/--/%/" -e "s/\*\///" > test.in

lint:
	$(LINT) $(CFLAGS) *.c
