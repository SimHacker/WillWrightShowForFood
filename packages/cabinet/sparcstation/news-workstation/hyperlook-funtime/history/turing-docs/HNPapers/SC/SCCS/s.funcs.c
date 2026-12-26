h17836
s 00000/00000/00401
d D 1.4 91/06/12 19:39:49 tim 4 3
c Graphical version w/ multiple sheets and vars
e
s 00000/00000/00401
d D 1.3 91/06/03 12:11:55 tim 3 2
c Graphical working version w/ references
e
s 00269/00260/00132
d D 1.2 91/05/14 23:30:08 tim 2 1
c First graphics version
e
s 00392/00000/00000
d D 1.1 91/05/12 12:12:49 tim 1 0
c date and time created 91/05/12 12:12:49 by tim
e
u
U
f e 0
t
T
I 1
D 2
/* %Z%%M% %I% %G% Tim NIblett */
E 2
I 2
/* %Z%%M% %I% %G% Tim Niblett */
E 2

#include <stdio.h>
#include <malloc.h>
#include <math.h>

#include "spread.h"
#include "hash.h"
#include "funcs.h"
#include "cell.h"
#include "blocks.h"
#include "eval.h"

#define MAXFUNS 255

static Findex *funarr[MAXFUNS];

static int Nfuns = 1;
static hash_entry **funtab;


Findex *ffind(INT16 n)
{
D 2
	return(funarr[n]);
E 2
I 2
  return(funarr[n]);
E 2
}

D 2
void fregister(char *name, Value (*fun)(Value *), int binop, int nargs, Vtype ret, int arraytype, void (*dep_fun)())
E 2
I 2
void fregister(char *name, Value (*fun)(Value *), int binop, int nargs,
	       Vtype ret, int arraytype, void (*dep_fun)(), Value (*eval_fun)())
E 2
{
D 2
	Findex *f = (Findex *)ALLOC(sizeof(Findex));
E 2
I 2
  Findex *f = (Findex *)ALLOC(sizeof(Findex));
  
  f->name = name;
  f->fun = fun;
  f->binop = binop;
  f->nargs = nargs;
  f->ret = ret;
  f->index = Nfuns;
  f->arraytype = arraytype;
  f->dep_fun = dep_fun;
  f->eval_fun = eval_fun;
E 2

D 2
	f->name = name;
	f->fun = fun;
	f->binop = binop;
	f->nargs = nargs;
	f->ret = ret;
	f->index = Nfuns;
	f->arraytype = arraytype;

	hash_intern(funtab, name, f);
	funarr[Nfuns++] = f;
E 2
I 2
  hash_intern(funtab, name, f);
  funarr[Nfuns++] = f;
E 2
}


Findex *flookup(char *name)
{
D 2
	return((Findex *)hash_intern(funtab, name, 0));
E 2
I 2
  return((Findex *)hash_intern(funtab, name, 0));
E 2
}

/*	Casting values
 *
 */
FLOAT  V_TO_NUM(Value v)	/* Make a MACRO */
{
D 2
	if (VTYPE(v) == V_NUM)
		return(v.v.n);
	return(0.0);
E 2
I 2
  if (VTYPE(v) == V_NUM)
    return(v.v.n);
  return(0.0);
E 2
}


/*	Some basic functions
 *
 */
Value Equal(Value *argv)
{
D 2
	Value val;
	
	VTYPE(val) = V_BOOL;
	if (VTYPE(argv[0]) != VTYPE(argv[1])) {
		val.v.b = 0;
		return(val);
	}
	switch(VTYPE(argv[0])) {
		case V_ERR:
		case V_NULL:
		case V_ANY:
			val.v.b = 0;
			break;
		case V_NUM:
			val.v.b = argv[0].v.n == argv[1].v.n;
			break;
		case V_STRING:
			if (!strcmp(argv[0].v.s, argv[1].v.s))
				val.v.b = 1;
			else
				val.v.b = 0;
			break;
		case V_BOOL:
			val.v.b = argv[0].v.b == argv[1].v.b;
			break;
	}
	return(val);
E 2
I 2
  Value val;
  
  VTYPE(val) = V_BOOL;
  if (VTYPE(argv[0]) != VTYPE(argv[1])) {
    val.v.b = 0;
    return(val);
  }
  switch(VTYPE(argv[0])) {
  case V_ERR:
  case V_NULL:
  case V_ANY:
    val.v.b = 0;
    break;
  case V_NUM:
    val.v.b = argv[0].v.n == argv[1].v.n;
    break;
  case V_STRING:
    if (!strcmp(argv[0].v.s, argv[1].v.s))
      val.v.b = 1;
    else
      val.v.b = 0;
    break;
  case V_BOOL:
    val.v.b = argv[0].v.b == argv[1].v.b;
    break;
  }
  return(val);
E 2
}
Value LessEqual(Value *argv)
{
D 2
	Value val;
	
	VTYPE(val) = V_BOOL;
	if (VTYPE(argv[0]) != VTYPE(argv[1])) {
		val.v.b = 0;
		return(val);
	}
	switch(VTYPE(argv[0])) {
		case V_ERR:
		case V_NULL:
		case V_ANY:
			val.v.b = 0;
			break;
		case V_NUM:
			val.v.b = argv[0].v.n <= argv[1].v.n;
			break;
		case V_STRING:
			if (strcmp(argv[0].v.s, argv[1].v.s) < 1)
				val.v.b = 1;
			else
				val.v.b = 0;
			break;
		case V_BOOL:
			val.v.b = argv[0].v.b <= argv[1].v.b;
			break;
	}
	return(val);
E 2
I 2
  Value val;
  
  VTYPE(val) = V_BOOL;
  if (VTYPE(argv[0]) != VTYPE(argv[1])) {
    val.v.b = 0;
    return(val);
  }
  switch(VTYPE(argv[0])) {
  case V_ERR:
  case V_NULL:
  case V_ANY:
    val.v.b = 0;
    break;
  case V_NUM:
    val.v.b = argv[0].v.n <= argv[1].v.n;
    break;
  case V_STRING:
    if (strcmp(argv[0].v.s, argv[1].v.s) < 1)
      val.v.b = 1;
    else
      val.v.b = 0;
    break;
  case V_BOOL:
    val.v.b = argv[0].v.b <= argv[1].v.b;
    break;
  }
  return(val);
E 2
}

Value GreaterEqual(Value *argv)
{
D 2
	Value val;
	
	VTYPE(val) = V_BOOL;
	if (VTYPE(argv[0]) != VTYPE(argv[1])) {
		val.v.b = 0;
		return(val);
	}
	switch(VTYPE(argv[0])) {
		case V_ERR:
		case V_NULL:
		case V_ANY:
			val.v.b = 0;
			break;
		case V_NUM:
			val.v.b = argv[0].v.n >= argv[1].v.n;
			break;
		case V_STRING:
			if (strcmp(argv[0].v.s, argv[1].v.s) >= 0)
				val.v.b = 1;
			else
				val.v.b = 0;
			break;
		case V_BOOL:
			val.v.b = argv[0].v.b >= argv[1].v.b;
			break;
	}
	return(val);
E 2
I 2
  Value val;
  
  VTYPE(val) = V_BOOL;
  if (VTYPE(argv[0]) != VTYPE(argv[1])) {
    val.v.b = 0;
    return(val);
  }
  switch(VTYPE(argv[0])) {
  case V_ERR:
  case V_NULL:
  case V_ANY:
    val.v.b = 0;
    break;
  case V_NUM:
    val.v.b = argv[0].v.n >= argv[1].v.n;
    break;
  case V_STRING:
    if (strcmp(argv[0].v.s, argv[1].v.s) >= 0)
      val.v.b = 1;
    else
      val.v.b = 0;
    break;
  case V_BOOL:
    val.v.b = argv[0].v.b >= argv[1].v.b;
    break;
  }
  return(val);
E 2
}
Value Less(Value *argv)
{
D 2
	Value val;
	
	VTYPE(val) = V_BOOL;
	if (VTYPE(argv[0]) != VTYPE(argv[1])) {
		val.v.b = 0;
		return(val);
	}
	switch(VTYPE(argv[0])) {
		case V_ERR:
		case V_NULL:
		case V_ANY:
			val.v.b = 0;
			break;
		case V_NUM:
			val.v.b = argv[0].v.n < argv[1].v.n;
			break;
		case V_STRING:
			if (strcmp(argv[0].v.s, argv[1].v.s) == -1)
				val.v.b = 1;
			else
				val.v.b = 0;
			break;
		case V_BOOL:
			val.v.b = argv[0].v.b < argv[1].v.b;
			break;
	}
	return(val);
E 2
I 2
  Value val;
  
  VTYPE(val) = V_BOOL;
  if (VTYPE(argv[0]) != VTYPE(argv[1])) {
    val.v.b = 0;
    return(val);
  }
  switch(VTYPE(argv[0])) {
  case V_ERR:
  case V_NULL:
  case V_ANY:
    val.v.b = 0;
    break;
  case V_NUM:
    val.v.b = argv[0].v.n < argv[1].v.n;
    break;
  case V_STRING:
    if (strcmp(argv[0].v.s, argv[1].v.s) == -1)
      val.v.b = 1;
    else
      val.v.b = 0;
    break;
  case V_BOOL:
    val.v.b = argv[0].v.b < argv[1].v.b;
    break;
  }
  return(val);
E 2
}

Value Greater(Value *argv)
{
D 2
	Value val;
	
	VTYPE(val) = V_BOOL;
	if (VTYPE(argv[0]) != VTYPE(argv[1])) {
		val.v.b = 0;
		return(val);
	}
	switch(VTYPE(argv[0])) {
		case V_ERR:
		case V_NULL:
		case V_ANY:
			val.v.b = 0;
			break;
		case V_NUM:
			val.v.b = argv[0].v.n > argv[1].v.n;
			break;
		case V_STRING:
			if (strcmp(argv[0].v.s, argv[1].v.s) == 1)
				val.v.b = 1;
			else
				val.v.b = 0;
			break;
		case V_BOOL:
			val.v.b = argv[0].v.b > argv[1].v.b;
			break;
	}
	return(val);
E 2
I 2
  Value val;
  
  VTYPE(val) = V_BOOL;
  if (VTYPE(argv[0]) != VTYPE(argv[1])) {
    val.v.b = 0;
    return(val);
  }
  switch(VTYPE(argv[0])) {
  case V_ERR:
  case V_NULL:
  case V_ANY:
    val.v.b = 0;
    break;
  case V_NUM:
    val.v.b = argv[0].v.n > argv[1].v.n;
    break;
  case V_STRING:
    if (strcmp(argv[0].v.s, argv[1].v.s) == 1)
      val.v.b = 1;
    else
      val.v.b = 0;
    break;
  case V_BOOL:
    val.v.b = argv[0].v.b > argv[1].v.b;
    break;
  }
  return(val);
E 2
}

Value Plus(Value *argv)
{
D 2
	Value val;

	VTYPE(val) = V_NUM;
	val.v.n = (FLOAT)V_TO_NUM(argv[0]) + (FLOAT)V_TO_NUM(argv[1]);
	return(val);
E 2
I 2
  Value val;
  
  VTYPE(val) = V_NUM;
  val.v.n = (FLOAT)V_TO_NUM(argv[0]) + (FLOAT)V_TO_NUM(argv[1]);
  return(val);
E 2
}

Value Minus(Value *argv)
{
D 2
	Value val;

	VTYPE(val) = V_NUM;
	val.v.n = V_TO_NUM(argv[0])-V_TO_NUM(argv[1]);
	return(val);
E 2
I 2
  Value val;
  
  VTYPE(val) = V_NUM;
  val.v.n = V_TO_NUM(argv[0])-V_TO_NUM(argv[1]);
  return(val);
E 2
}

Value Mul(Value *argv)
{
D 2
	Value val;

	VTYPE(val) = V_NUM;
	val.v.n = V_TO_NUM(argv[0])*V_TO_NUM(argv[1]);
	return(val);
E 2
I 2
  Value val;
  
  VTYPE(val) = V_NUM;
  val.v.n = V_TO_NUM(argv[0])*V_TO_NUM(argv[1]);
  return(val);
E 2
}

Value Div(Value * argv) 
{
D 2
	Value val;

	VTYPE(val) = V_NUM;
	if (V_TO_NUM(argv[1]) == 0.0)
		val.v.n = 0.0;
	else
		val.v.n = V_TO_NUM(argv[0])/V_TO_NUM(argv[1]);
	return(val);
E 2
I 2
  Value val;
  
  VTYPE(val) = V_NUM;
  if (V_TO_NUM(argv[1]) == 0.0)
    val.v.n = 0.0;
  else
    val.v.n = V_TO_NUM(argv[0])/V_TO_NUM(argv[1]);
  return(val);
E 2
}

Value Id(Value *argv)
{
D 2
	Value val;
	return(argv[0]);
E 2
I 2
  Value val;
  return(argv[0]);
E 2
}

void sum_deps(Cell *cell,  int argc, Exp **argv, BOOLEAN mode)
{
  INT16 br, bc, tr, tc, or, oc;
  int r, c;
  Table *t = cell->t;
  Cell *tmpcell;
D 2

E 2
I 2
  
E 2
  if (argc != 2)
    return;
  if (argv[0]->type != CELL || argv[1]->type != CELL)
    return;
  br = cellsum(cell->where,argv[0]->u.r).row; 
  bc = cellsum(cell->where,argv[0]->u.r).col;
  tr = cellsum(cell->where,argv[1]->u.r).row; 
  tc = cellsum(cell->where,argv[1]->u.r).col;
  organise(&br, &bc, &tr, &tc);
  for (r = br; r <= tr; r++)
    for (c = bc; c <= tc; c++)
D 2
      (tmpcell = TABLE(cell->t, cellmake(r,c)))->depend = 
E 2
I 2
      (tmpcell = new_cell(cell->t, cellmake(r,c)))->depend = 
E 2
	mode ? add_cell_list(cell, tmpcell->depend) : 
	  remove_cell_list(cell, tmpcell->depend);
}

D 2
/*
Value Sum(Exp **argv)
E 2
I 2

Value Sum(Cell *cell, Exp **argv)
E 2
{
D 2
	Value val;
	Exp *e;
	INT16 srow, scol, erow, ecol;
	register int i, j;
	register FLOAT sum = 0.0;
	Cell ***tbl;
E 2
I 2
  Value val;
  Exp *e;
  INT16 br, bc, tr, tc, r, c;
  register FLOAT sum = 0.0;
  Table *table;
  Cell *tmpcell;
E 2

D 2
	assert(*argv)
	e = *argv;
	if (e->type != VAR) {
		VTYPE(val) = V_NULL;
		val.v.n = 0.0;
		return(val);
	}	
	assert(e->u.c && e->u.c->block && e->u.c->table)
	tbl = e->u.c->table->tbl;
	srow = e->u.c->block->start->row;
	scol = e->u.c->block->start->col;
	erow = e->u.c->block->stop->row;
	ecol = e->u.c->block->stop->col;

	for (i = srow; i < erow+1; i++)
		for (j=scol; j < ecol+1; j++) {
			sum += V_TO_NUM(new_cell(e->u.c->table, i, j)->v);
		}
	VTYPE(val) = V_NUM;
	VALUE(val).n = sum;
	return(val);
E 2
I 2
  if (!(argv[0]->type == CELL && argv[1]->type == CELL)) {
    VTYPE(val) = V_NULL;
    val.v.n = 0.0;
    return(val);
  }	
  table = cell->t;
  
  br = cellsum(cell->where,argv[0]->u.r).row; 
  bc = cellsum(cell->where,argv[0]->u.r).col;
  tr = cellsum(cell->where,argv[1]->u.r).row; 
  tc = cellsum(cell->where,argv[1]->u.r).col;
  
  for (r = br; r <= tr; r++)
    for (c=bc; c <= tc; c++) {
      tmpcell = TABLE(table, cellmake(r,c));
      if (tmpcell)
	sum += V_TO_NUM(eval(tmpcell, tmpcell->exp));
    }
  VTYPE(val) = V_NUM;
  VALUE(val).n = sum;
  return(val);
E 2
}
D 2
*/
E 2

I 2

E 2
Value If(Value *argv)
{
D 2
	Value test = argv[0], ifpart, elsepart;
	
	if (VTYPE(test) != V_BOOL)
		return(argv[2]);
	else if (VALUE(test).b)
		return(argv[1]);
	else
		return(argv[2]);
E 2
I 2
  Value test = argv[0], ifpart, elsepart;
  
  if (VTYPE(test) != V_BOOL)
    return(argv[2]);
  else if (VALUE(test).b)
    return(argv[1]);
  else
    return(argv[2]);
E 2
}

Value Date(Value *argv)
{
D 2
	Value val;
	char *date_string(long);
	
	long jul = argv[0].v.n;
	VTYPE(val) = V_STRING;
	val.v.s = date_string((long)jul);
E 2
I 2
  Value val;
  char *date_string(long);
  
  long jul = argv[0].v.n;
  VTYPE(val) = V_STRING;
  val.v.s = date_string((long)jul);
E 2
}

Value MathFun1(FLOAT (*fun)(double), double d)
{
D 2
	Value v;

	VTYPE(v) = V_NUM;
	VALUE(v).n = (*fun)(d);
	return(v);
E 2
I 2
  Value v;
  
  VTYPE(v) = V_NUM;
  VALUE(v).n = (*fun)(d);
  return(v);
E 2
}

Value MathFun2(FLOAT (*fun)(double, double), double d1, double d2)
{
D 2
	Value v;

	VTYPE(v) = V_NUM;
	VALUE(v).n = (*fun)(d1, d2);
	return(v);
E 2
I 2
  Value v;
  
  VTYPE(v) = V_NUM;
  VALUE(v).n = (*fun)(d1, d2);
  return(v);
E 2
}

D 2
Value Log(Value *argv)	{ return(MathFun1(log, V_TO_NUM(argv[0]))); }
Value Sin(Value *argv)	{ return(MathFun1(sin, V_TO_NUM(argv[0]))); }
Value Cos(Value *argv)	{ return(MathFun1(cos, V_TO_NUM(argv[0]))); }


E 2
I 2
Value Log(Value *argv) {
  return(MathFun1(log, V_TO_NUM(argv[0])));
}
Value Sin(Value *argv)	{
  return(MathFun1(sin, V_TO_NUM(argv[0])));
}
Value Cos(Value *argv)	{
  return(MathFun1(cos, V_TO_NUM(argv[0])));
}
     
     
E 2
void init_funs(void)
{
D 2
	hash_init(&funtab);
	fregister("Id",		Id,		NORFUN, 1, V_ANY, PLAIN, 0);
	fregister("equals",	Equal,		BINFUN,	2, V_ANY, PLAIN, 0);
	fregister("le",		LessEqual,	BINFUN,	2, V_ANY, PLAIN, 0);
	fregister("ge",		GreaterEqual,	BINFUN,	2, V_ANY, PLAIN, 0);
	fregister("lt",		Less,		BINFUN,	2, V_ANY, PLAIN, 0);
	fregister("gt",		Greater,	BINFUN,	2, V_ANY, PLAIN, 0);
	fregister("+", 		Plus,		BINFUN, 2, V_NUM, PLAIN, 0);
	fregister("-", 		Minus,		BINFUN, 2, V_NUM, PLAIN, 0);
	fregister("*", 		Mul,		BINFUN, 2, V_NUM, PLAIN, 0);
	fregister("/", 		Div,		BINFUN, 2, V_NUM, PLAIN, 0);
/*	fregister("sum",	Sum,		NORFUN, 1, V_NUM, ARR,   sum_deps); */
	fregister("ln", 	Log,		NORFUN, 1, V_NUM, PLAIN, 0);
	fregister("sin",	Sin,		NORFUN, 1, V_NUM, PLAIN, 0);
	fregister("cos",	Cos,		NORFUN, 1, V_NUM, PLAIN, 0);
	fregister("if",		If,		NORFUN, 3, V_ANY, PLAIN, 0);
E 2
I 2
  hash_init(&funtab);
  fregister("Id",	Id,		NORFUN, 1, V_ANY, PLAIN, 0, 0);
  fregister("equals",	Equal,		BINFUN,	2, V_ANY, PLAIN, 0, 0);
  fregister("le",	LessEqual,	BINFUN,	2, V_ANY, PLAIN, 0, 0);
  fregister("ge",	GreaterEqual,	BINFUN,	2, V_ANY, PLAIN, 0, 0);
  fregister("lt",	Less,		BINFUN,	2, V_ANY, PLAIN, 0, 0);
  fregister("gt",	Greater,	BINFUN,	2, V_ANY, PLAIN, 0, 0);
  fregister("+", 	Plus,		BINFUN, 2, V_NUM, PLAIN, 0, 0);
  fregister("-", 	Minus,		BINFUN, 2, V_NUM, PLAIN, 0, 0);
  fregister("*", 	Mul,		BINFUN, 2, V_NUM, PLAIN, 0, 0);
  fregister("/", 	Div,		BINFUN, 2, V_NUM, PLAIN, 0, 0);
  fregister("sum",	0,		NORFUN, 2, V_NUM, ARR,  sum_deps, Sum);
  fregister("ln",	Log,		NORFUN, 1, V_NUM, PLAIN, 0, 0);
  fregister("sin",	Sin,		NORFUN, 1, V_NUM, PLAIN, 0, 0);
  fregister("cos",	Cos,		NORFUN, 1, V_NUM, PLAIN, 0, 0);
  fregister("if",	If,		NORFUN, 3, V_ANY, PLAIN, 0, 0);
E 2
}


Fun *new_funref(void)
{
D 2
	Fun *f = (Fun *)ALLOC(sizeof(Fun));

	f->fun = 0;
	f -> argv = 0;
	return(f);
E 2
I 2
  Fun *f = (Fun *)ALLOC(sizeof(Fun));
  
  f->fun = 0;
  f -> argv = 0;
  return(f);
E 2
}

E 1
