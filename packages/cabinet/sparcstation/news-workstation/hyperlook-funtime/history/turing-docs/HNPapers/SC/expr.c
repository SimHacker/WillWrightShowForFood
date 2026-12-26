/* %Z%%M% %I% %G% Tim NIblett */
     
#include <stdio.h>
#include <malloc.h>
#include "spread.h"
#include "funcs.h"
#include "values.h"
#include "blocks.h"
#include "decompile.h"
#include "cell.h"
#include "edit.h"
#include "expr.h"
#include "eval.h"
     
/* A simple stack mechanism */
static int ecount = 0;
Exp *estack[MAXARGS+1];

/*	Create a new blank expression
 */
     
Exp *new_exp(void)
{
  Exp *e = (Exp *)ALLOC(sizeof(Exp));
  
  e->type = V_NULL;
  e->u.v = new_num_value(0);
  e->refcnt = 0;
  return(e);
}

/*	Create an expression for a function
 */

Exp *expr(char *name, Exp **argv)
{
  Findex *f;
  Exp *e = new_exp();
  int i, argc;

  assert(name)
  if (!argv || !(f = flookup(name))) {
    printf("Can't find function: %s\n", name);
    clear_expression(e);
    return((Exp *)0);
  }
  e->type = FUN;
  e->u.f = new_funref();
  e->u.f->fun = f->index;
  for (argc = 0; argv[argc]; argc++);
  e->u.f->argv = (Exp **)ALLOC(sizeof(Exp *) * argc);
  for (i = 0; i < argc; i++)
    e->u.f->argv[i] = argv[i];
  e->u.f->argc = argc;
  return(e);
}

/*	Make a list of two expresions
 */
Exp **epair(Exp *e1, Exp *e2)
{
  Exp **e = (Exp **)ALLOC((3*sizeof(Exp *)));
  
  e[0] = e1; 
  e[1] = e2; 
  e[2] = 0;
  return(e);
}

/*	Add element to end of list
 */
Exp **eadd(Exp **list, Exp *el)
{
  if (!list || ecount == MAXARGS - 1)
    return 0;
  estack[ecount] = el;
  ecount++;
  estack[ecount] = 0;
  return(estack);
}

/*	Create a new elist (initialize the stack)
 */
Exp **elist(Exp *e1)
{
  estack[0] = e1;
  ecount = 1;
  estack[ecount] = 0;
  return(estack);
} 

Exp *sexp(char *s)
{
  Value v;
  Exp *e = new_exp();
  
  e->u.v = new_string_value(s);
  return(e);
}

/* Cell */
Exp *vexp(CellRef ref)
{
  Exp *e = new_exp();

  e->type = CELL;
  e->u.r = ref;
  return e;
}

/* Var (aka alias) */
Exp *aexp(char *name, CellRef offset)
{
  Var *v;
  Exp *e = new_exp();

  if (!(v = hash_intern(main_table->names, name, 0))) {
    e->u.v = new_err_value();
    return e;
  }
  e->type = VAR;
  e->u.c.var = v;
  e->u.c.off = offset;
  return e;
}

/* Number */
Exp *nexp(FLOAT d)
{
  Value v;
  Exp *e = new_exp();
  
  e->u.v = new_num_value(d);
  return(e);
}

/* NEW */
int constant_exp(Exp *e)
{
  return(e->type == CONST);
}

/* NEW */
void clear_expression(Exp *e)
{
  if (!e)
    return;
  if (e->refcnt) {
    e->refcnt--;
    return;
  }
  if (e->type == FUN) {
    if (e->u.f) {
      Exp **elist = e->u.f->argv;
      while (*elist)
	clear_expression(*elist++);
      FREE(e->u.f->argv); 
      FREE(e->u.f);
    }
    FREE(e); 
    return;
  }
  if (e->type == CONST || e->type == CELL || e->type == VAR) {
    FREE(e);
    return;
  }
}

/*
 * Copy an expression
 */
Exp *copy_expr(int drow, int dcol, Exp *e)
{
  return (Exp *)0;
}
