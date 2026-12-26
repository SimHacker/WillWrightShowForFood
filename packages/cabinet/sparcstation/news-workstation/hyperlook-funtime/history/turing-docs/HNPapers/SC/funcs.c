/* %Z%%M% %I% %G% Tim Niblett */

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
  return(funarr[n]);
}

void fregister(char *name, Value (*fun)(Value *), int binop, int nargs,
	       Vtype ret, int arraytype, void (*dep_fun)(), Value (*eval_fun)())
{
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

  hash_intern(funtab, name, f);
  funarr[Nfuns++] = f;
}


Findex *flookup(char *name)
{
  return((Findex *)hash_intern(funtab, name, 0));
}

/*	Casting values
 *
 */
FLOAT  V_TO_NUM(Value v)	/* Make a MACRO */
{
  if (VTYPE(v) == V_NUM)
    return(v.v.n);
  return(0.0);
}


/*	Some basic functions
 *
 */
Value Equal(Value *argv)
{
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
}
Value LessEqual(Value *argv)
{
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
}

Value GreaterEqual(Value *argv)
{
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
}
Value Less(Value *argv)
{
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
}

Value Greater(Value *argv)
{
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
}

Value Plus(Value *argv)
{
  Value val;
  
  VTYPE(val) = V_NUM;
  val.v.n = (FLOAT)V_TO_NUM(argv[0]) + (FLOAT)V_TO_NUM(argv[1]);
  return(val);
}

Value Minus(Value *argv)
{
  Value val;
  
  VTYPE(val) = V_NUM;
  val.v.n = V_TO_NUM(argv[0])-V_TO_NUM(argv[1]);
  return(val);
}

Value Mul(Value *argv)
{
  Value val;
  
  VTYPE(val) = V_NUM;
  val.v.n = V_TO_NUM(argv[0])*V_TO_NUM(argv[1]);
  return(val);
}

Value Div(Value * argv) 
{
  Value val;
  
  VTYPE(val) = V_NUM;
  if (V_TO_NUM(argv[1]) == 0.0)
    val.v.n = 0.0;
  else
    val.v.n = V_TO_NUM(argv[0])/V_TO_NUM(argv[1]);
  return(val);
}

Value Id(Value *argv)
{
  Value val;
  return(argv[0]);
}

void sum_deps(Cell *cell,  int argc, Exp **argv, BOOLEAN mode)
{
  INT16 br, bc, tr, tc, or, oc;
  int r, c;
  Table *t = cell->t;
  Cell *tmpcell;
  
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
      (tmpcell = new_cell(cell->t, cellmake(r,c)))->depend = 
	mode ? add_cell_list(cell, tmpcell->depend) : 
	  remove_cell_list(cell, tmpcell->depend);
}


Value Sum(Cell *cell, Exp **argv)
{
  Value val;
  Exp *e;
  INT16 br, bc, tr, tc, r, c;
  register FLOAT sum = 0.0;
  Table *table;
  Cell *tmpcell;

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
}


Value If(Value *argv)
{
  Value test = argv[0], ifpart, elsepart;
  
  if (VTYPE(test) != V_BOOL)
    return(argv[2]);
  else if (VALUE(test).b)
    return(argv[1]);
  else
    return(argv[2]);
}

Value Date(Value *argv)
{
  Value val;
  char *date_string(long);
  
  long jul = argv[0].v.n;
  VTYPE(val) = V_STRING;
  val.v.s = date_string((long)jul);
}

Value MathFun1(FLOAT (*fun)(double), double d)
{
  Value v;
  
  VTYPE(v) = V_NUM;
  VALUE(v).n = (*fun)(d);
  return(v);
}

Value MathFun2(FLOAT (*fun)(double, double), double d1, double d2)
{
  Value v;
  
  VTYPE(v) = V_NUM;
  VALUE(v).n = (*fun)(d1, d2);
  return(v);
}

Value Log(Value *argv) {
  return(MathFun1(log, V_TO_NUM(argv[0])));
}
Value Sin(Value *argv)	{
  return(MathFun1(sin, V_TO_NUM(argv[0])));
}
Value Cos(Value *argv)	{
  return(MathFun1(cos, V_TO_NUM(argv[0])));
}
     
     
void init_funs(void)
{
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
}


Fun *new_funref(void)
{
  Fun *f = (Fun *)ALLOC(sizeof(Fun));
  
  f->fun = 0;
  f -> argv = 0;
  return(f);
}

