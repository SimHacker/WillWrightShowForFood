h05125
s 00026/00020/00149
d D 1.4 91/06/12 19:39:48 tim 4 3
c Graphical version w/ multiple sheets and vars
e
s 00018/00000/00151
d D 1.3 91/06/03 12:11:54 tim 3 2
c Graphical working version w/ references
e
s 00001/00000/00150
d D 1.2 91/05/14 23:30:07 tim 2 1
c First graphics version
e
s 00150/00000/00000
d D 1.1 91/05/12 12:12:49 tim 1 0
c date and time created 91/05/12 12:12:49 by tim
e
u
U
f e 0
t
T
I 1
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
     
I 4
/* A simple stack mechanism */
static int ecount = 0;
Exp *estack[MAXARGS+1];
E 4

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
D 4
  
E 4
I 4
  int i, argc;

E 4
  assert(name)
D 4
    if (!(f = flookup(name))) {
      printf("Can't find function: %s\n", name);
      clear_expression(e);
      return((Exp *)0);
    }
E 4
I 4
  if (!argv || !(f = flookup(name))) {
    printf("Can't find function: %s\n", name);
    clear_expression(e);
    return((Exp *)0);
  }
E 4
  e->type = FUN;
  e->u.f = new_funref();
  e->u.f->fun = f->index;
D 4
  e->u.f->argv = argv;
I 2
  e->u.f->argc = f->nargs;
E 4
I 4
  for (argc = 0; argv[argc]; argc++);
  e->u.f->argv = (Exp **)ALLOC(sizeof(Exp *) * argc);
  for (i = 0; i < argc; i++)
    e->u.f->argv[i] = argv[i];
  e->u.f->argc = argc;
E 4
E 2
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
D 4
  register int i = 0;
  while (list[i]) i++;
  list[i] = el;
  return(list);
E 4
I 4
  if (!list || ecount == MAXARGS - 1)
    return 0;
  estack[ecount] = el;
  ecount++;
  estack[ecount] = 0;
  return(estack);
E 4
}

D 4
/*	Create a new elist
E 4
I 4
/*	Create a new elist (initialize the stack)
E 4
 */
Exp **elist(Exp *e1)
{
D 4
  Exp **e = (Exp **)ALLOC((MAXARGS*sizeof(Exp *)));
  register int i;
  
  for (i = 0; i < MAXARGS; i++)
    e[i] = 0;
  e[0] = e1;
  return(e);
E 4
I 4
  estack[0] = e1;
  ecount = 1;
  estack[ecount] = 0;
  return(estack);
E 4
} 

Exp *sexp(char *s)
{
  Value v;
  Exp *e = new_exp();
  
  e->u.v = new_string_value(s);
  return(e);
}

I 3
/* Cell */
E 3
Exp *vexp(CellRef ref)
{
  Exp *e = new_exp();

  e->type = CELL;
  e->u.r = ref;
  return e;
}

I 3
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
E 3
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
E 1
