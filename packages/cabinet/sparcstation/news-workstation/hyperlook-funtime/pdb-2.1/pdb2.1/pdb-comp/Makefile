include ../Makefile.param
include ../Makefile.$(HOSTTYPE)

PDBFLAGS=

INPUT=		input/scan.o\
		input/parse.o

TYPE=		type/class.o\
		type/cmp.o\
		type/enum.o\
		type/struct.o\
		type/texpr.o\
		type/typedef.o

FUNC=		func/class.o\
		func/context.o\
		func/frame.o\
		func/func.o\
		func/ident.o\
		func/output.o\
		func/prog.o

OP=		op/code.o\
		op/eval.o\
		op/flow.o\
		op/new.o\
		op/op.o\
		op/print.o\
		op/void.o

EXPR=		expr/cast.o\
		expr/cmp.o\
		expr/code.o\
		expr/copy.o\
		expr/cost.o\
		expr/del.o\
		expr/depend.o\
		expr/expr.o\
		expr/flow.o\
		expr/new.o\
		expr/use.o\
		expr/void.o

STAT=		stat/break.o\
		stat/code.o\
		stat/copy.o\
		stat/cost.o\
		stat/del.o\
		stat/flow.o\
		stat/loop.o\
		stat/new.o\
		stat/return.o\
		stat/use.o\
		stat/print.o

OBJ=		$(INPUT)\
		$(TYPE)\
		$(FUNC)\
		$(OP)\
		$(EXPR)\
		$(STAT)

UTIL=		util/qlalloc.o\
		util/name.o\
		util/error.o\
		util/rsrc.o

all: pdb-comp

install: all
	$(INSTALL) -s pdb-comp $(PDBBIN)/pdb-comp

clean:
	$(RM) pdb-comp input/scan.c input/parse.c input/y.output incl/token.h\
		main.o $(OBJ) $(TMPFILES)

pdb-comp: main.o $(UTIL) $(OBJ)
	$(CC) -o pdb-comp main.o $(LDFLAGS) $(UTIL) $(OBJ)

input: $(INPUT)
type: $(TYPE)
func: $(FUNC)
op: $(OP)
expr: $(EXPR)
stat: $(STAT)

input/scan.c: input/scan.l
	$(LEX) input/scan.l
	@$(MV) lex.yy.c input/scan.c

input/scan.o: input/scan.c incl/token.h
	$(CC) $(INCL) $(DFLAGS) -c input/scan.c
	@$(MV) scan.o input/scan.o

input/parse.c: input/parse.y
	$(YACC) -v input/parse.y
	@$(MV) y.tab.c input/parse.c
	@$(MV) y.output input/y.output

input/parse.o: input/parse.c incl/token.h
	$(CC) $(INCL) $(DFLAGS) -c input/parse.c
	@$(MV) parse.o input/parse.o


# should depend on input/parse.y
incl/token.h:
	yacc -d input/parse.y
	@$(MV) y.tab.h incl/token.h
	@$(RM) y.tab.c

lint:
	$(LINT) $(CFLAGS) *.c */*.c
