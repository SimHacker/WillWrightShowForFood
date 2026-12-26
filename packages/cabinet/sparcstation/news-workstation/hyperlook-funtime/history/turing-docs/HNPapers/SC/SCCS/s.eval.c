h21283
s 00000/00000/00261
d D 1.4 91/06/12 19:39:47 tim 4 3
c Graphical version w/ multiple sheets and vars
e
s 00108/00055/00153
d D 1.3 91/06/03 12:11:52 tim 3 2
c Graphical working version w/ references
e
s 00044/00027/00164
d D 1.2 91/05/14 23:30:06 tim 2 1
c First graphics version
e
s 00191/00000/00000
d D 1.1 91/05/12 12:12:48 tim 1 0
c date and time created 91/05/12 12:12:48 by tim
e
u
U
f e 0
t
T
I 1
/* %Z%%M% %I% %G% Tim NIblett */
I 2
/* \input cnoweb */
E 2

D 2

E 2
#include <stdio.h>
#include <strings.h>
#include <malloc.h>
#include "spread.h"
#include "funcs.h"
#include "expr.h"
#include "values.h"
#include "blocks.h"
#include "cell.h"
#include "decompile.h"
#include "eval.h"

I 3
static CellList *cells_to_update = 0;

E 3
I 2
/* Two flags control evaluation: C_INVALID and C_UPDATE.
   C_INVALID is set true by the propagate pass and sets all
   cells dependent on the one which has been changed. C_UPDATE
   is true of a cell theat is under evaluation currently.  It avoids
   the problem of entering infinite evaluation loops.

   Eval does the evaluation, sets the corrct value in the cell, and
   sets the C_INVALID flag as appropriate.
*/

I 3
static Value change_cell_value(Cell *c, Value v)
{
  c->flags &= ~C_INVALID;
  if (values_differ(c->v, v))
    c->flags |= C_CHANGED;
  return c->v = v;
}

E 3
E 2
Value eval(Cell *c, Exp *e)
{
  register Findex *f;
  register int i, argc;
  register CellRef ref;
  Value *vals;
  Value ret;
  Cell* cc;

  if (!e) {
    c->flags &= ~C_INVALID;
    return c->v;
  }
I 3
  if (c->flags & C_UPDATE)
    return c->v;

E 3
  switch (e->type) {
  case CONST:
D 2
    return e->u.v;
E 2
I 2
D 3
    c->flags &= ~C_INVALID;
    return (c->v = e->u.v);
E 2
  case VAR:
I 2
    c->flags &= C_INVALID;
E 2
    return new_null_value();
E 3
I 3
    return change_cell_value(c, e->u.v);
  case VAR: {
    Table *push_table = main_table; 
    Var *var = e->u.c.var;
    Value ret;
    Cell *ccc;

    main_table = var->t;
    ccc = TOUCHCELL(cellrelative(e->u.c.off, var->ref));
    ret = eval(ccc, ccc->exp);
    return change_cell_value(c, ret);
    main_table = push_table;
    return ret;
  }
E 3
  case FUN:
    f = ffind(e->u.f->fun);
D 2
    vals = (Value *)ALLOC(sizeof(Value)*(f->nargs));
    for (argc = 0; argc < f->nargs; argc++) 
      vals[argc] = eval(c, e->u.f->argv[argc]);
    ret =  (*f->fun)(vals);
    FREE(vals);
    return ret;
E 2
I 2
    if (f->arraytype) {
D 3
      c->v = (*f->eval_fun)(c, e->u.f->argv);
E 3
I 3
      (void)change_cell_value(c, (*f->eval_fun)(c, e->u.f->argv));
E 3
    } else {
      vals = (Value *)ALLOC(sizeof(Value)*(f->nargs));
      for (argc = 0; argc < f->nargs; argc++) 
	vals[argc] = eval(c, e->u.f->argv[argc]);
D 3
      c->v =  (*f->fun)(vals);
E 3
I 3
      (void)change_cell_value(c, (*f->fun)(vals));
E 3
      FREE(vals);
    }
D 3
    c->flags &= ~C_INVALID;
E 3
I 3
    c->flags &= ~C_UPDATE;
E 3
    return c->v;
E 2
  case CELL:
D 3
    cc = THECELL(cellsum(c->where, e->u.r));
D 2
    if (cc->flags & C_INVALID) {
      cc->v = eval(cc, cc->exp);
      cc->flags &= ~C_INVALID;
E 2
I 2
    if (cc->flags & C_UPDATE)
      c->v = cc->v;
    else if (cc->flags & C_INVALID) {
E 3
I 3
    if (!(cc = new_cell(main_table, cellrelative(e->u.r, c->where))))
      return change_cell_value(c, new_err_value());
    if (cc->flags & C_INVALID) {
      c->flags |= C_UPDATE;
E 3
      (void)eval(cc, cc->exp);
D 3
      c->v = cc->v;
      c->flags &= ~C_INVALID;
    } else {
      c->v = cc->v;
E 3
E 2
    }
D 2
    return cc->v;
E 2
I 2
D 3
    return c->v;
E 3
I 3
    c->flags &= ~C_UPDATE;
    return change_cell_value(c, cc->v);
E 3
E 2
  }
}

/*	Add to an expression's dependency list
 */

CellList *new_cell_list(Cell *c)
{
	CellList *clist = (CellList *)ALLOC(sizeof(CellList));

	clist->c = c;
	clist->next = 0;
	return(clist);
}

I 3
/* Free all the space on the list */
void free_cell_list(CellList *l)
{
  register CellList *next;

  while (l) {
    next = l->next;
    FREE(l);
    l = next;
  }
}

E 3
CellList *add_cell_list(Cell *c, CellList *l)
{
	register CellList *first = l;

	if (!l) {
		return(new_cell_list(c));
	}
	while (l) {
		if (!l->next) {
			l->next = new_cell_list(c);
			return(first);
		}
		l = l->next;
	}
	return(first);	/* Unnecessary */
D 3
}
E 3
I 3
      }
E 3

CellList *remove_cell_list(Cell *c, CellList *l)
{
	register CellList *first = l, *last;

	for (last = 0; l; last = l, l = l->next) {
		if (l->c == c) {
			if (last) {
				last->next = l->next;
				FREE(l);
				return(first);
			} else {
				last = l->next;
				FREE(l);
				return(last);
			}
		}
	}
	return(first);
}

D 2

E 2
void add_dependencies(Cell *c, Exp *e, BOOLEAN mode)
{
  Cell *depc;
  Findex *f;
  int argc;
I 3
  Var *v;
E 3

  switch (e->type) {
  case CONST:
    return;
  case VAR:
D 3
    return;
E 3
I 3
    v = e->u.c.var;
    depc = new_cell(v->t, cellrelative(e->u.c.off, v->ref));
    if (mode) {
      depc->depend = add_cell_list(c, depc->depend);
      v->depend = add_cell_list(c, v->depend);
    }
    else {
      depc->depend = remove_cell_list(c, depc->depend);
      v->depend = remove_cell_list(c, v->depend);
    }
    break;
E 3
  case FUN:
    f = ffind(e->u.f->fun);
    if (f->dep_fun) {
      (*f->dep_fun)(c, f->nargs, e->u.f->argv, mode);
    } else
      for (argc = 0; argc < f->nargs; argc++)
	add_dependencies(c, e->u.f->argv[argc], mode);
    break;
  case CELL:
D 2
    depc = TABLE(c->t, cellsum(c->where, e->u.r));
E 2
I 2
D 3
    depc = new_cell(c->t, cellsum(c->where, e->u.r));
E 3
I 3
    if ( !(depc = new_cell(c->t, cellrelative(e->u.r, c->where))))
      return;
E 3
E 2
    if (mode)
      depc->depend = add_cell_list(c, depc->depend);
D 3
    else
E 3
I 3
    else 
E 3
      depc->depend = remove_cell_list(c, depc->depend);
    break;
  }
  return;
}

/*
 *	Update values of cells given a new assignment
 */

D 3
/* 	Find all the cells which may change
 *	and label the cells as C_INVALID
 *	return the no. of cells which may change
E 3
I 3
/*      Do all the updates, and clear the update list
E 3
 */
D 3
int propagate_from_cell(Cell *cell)
E 3
I 3
void update_all_cells(void)
E 3
{
D 3
	int ndeps = 0;
	CellList *d = cell->depend;
E 3
I 3
  CellList *lst = cells_to_update;
E 3

D 3
	if (cell->flags & C_INVALID)
	  return 0;
	cell->flags |= C_INVALID;
	ndeps++;
E 3
I 3
  while (lst) {
    eval(lst->c, lst->c->exp);
    lst = lst->next;
  }
  free_cell_list(cells_to_update);
  cells_to_update = 0;
}
E 3

D 3
	if (!d) 
		return(0);
	while (d) {
		ndeps += propagate_from_cell(d->c);
		d = d->next;
	}
	return(ndeps);
E 3
I 3
void add_to_update_list(Cell *c)
{
  CellList *new;

  if (!c) return;

  if (!cells_to_update)
    cells_to_update = new_cell_list(c);
  else {
    new = new_cell_list(c);
    new->next = cells_to_update;
    cells_to_update = new;
  }
E 3
}

D 3
/*	Return the no. of cells which change
E 3
I 3
/* 	Find all the cells which may change
 *	and label the cells as C_INVALID
 *	return the no. of cells which may change
E 3
 */
D 3
int update_from_cell(Cell *c)
E 3
I 3
int propagate_from_cell(Cell *cell)
E 3
{
  int ndeps = 0;
D 3
  Value v;
  CellList *d = c->depend;
E 3
I 3
  CellList *d = cell->depend;
E 3
  
D 2
  if (!(c->flags & C_INVALID))
    return 0;
E 2
D 3
  if (!d) {
D 2
    if (values_differ(c->v, (v = eval(c, c->exp)))) {
      c->v = v;
E 2
I 2
    c->flags |= C_UPDATE;
    v = c->v;
    if (c->flags & C_INVALID && values_differ(v, eval(c, c->exp)))
E 2
      c->flags |= C_CHANGED;
D 2
      c->flags &= ~C_INVALID;
      return ++ndeps;
    } else
      c->flags &= ~C_INVALID;
    return ndeps;
E 2
I 2
    c->flags &= ~C_UPDATE;
E 2
  } else
D 2
  while (d) {
    ndeps += update_from_cell(d->c);
    d = d->next;
  }
E 2
I 2
    while (d) {
      ndeps += update_from_cell(d->c);
      d = d->next;
    }
E 3
I 3
  if (cell->flags & C_INVALID)
    return 0;
  cell->flags |= C_INVALID;
  ndeps++;
  
  if (!d)  {
    add_to_update_list(cell);
    return(0);
  }
  while (d) {
    ndeps += propagate_from_cell(d->c);
    d = d->next;
  }
E 3
E 2
  return(ndeps);
}

I 3
/* DEBUGGGING */
E 3
void print_explist(CellList *elist)
{
D 3
	for (; elist; elist = elist->next)
		printf("%s\n", decompile_cell(elist->c));
E 3
I 3
  for (; elist; elist = elist->next)
    printf("%s\n", decompile_cell(elist->c));
E 3
}

I 2
/* \endc */
E 2
E 1
