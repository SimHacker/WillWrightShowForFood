/* %Z%%M% %I% %G% Tim NIblett */
/* \input cnoweb */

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

static CellList
  *cells_to_update = 0,
  *cells_to_attach = 0;

/* Two flags control evaluation: C_INVALID and C_UPDATE.
   C_INVALID is set true by the propagate pass and sets all
   cells dependent on the one which has been changed. C_UPDATE
   is true of a cell theat is under evaluation currently.  It avoids
   the problem of entering infinite evaluation loops.

   Eval does the evaluation, sets the corrct value in the cell, and
   sets the C_INVALID flag as appropriate.
*/

static Value change_cell_value(Cell *c, Value v)
{
  c->flags &= ~C_INVALID;
  if (values_differ(c->v, v))
    c->flags |= C_CHANGED;
  return c->v = v;
}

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
  if (c->flags & C_UPDATE)
    return c->v;

  switch (e->type) {
  case CONST:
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
  case FUN:
    f = ffind(e->u.f->fun);
    if (f->arraytype) {
	(void)change_cell_value(c, (*f->eval_fun)(c, e->u.f->argv));
    } else {
      vals = (Value *)ALLOC(sizeof(Value)*(f->nargs));
      for (argc = 0; argc < f->nargs; argc++) 
	vals[argc] = eval(c, e->u.f->argv[argc]);
      (void)change_cell_value(c, (*f->fun)(vals));
      FREE(vals);
    }
    c->flags &= ~C_UPDATE;
    return c->v;
  case CELL:
    if (!(cc = new_cell(main_table, cellrelative(e->u.r, c->where))))
      return change_cell_value(c, new_err_value());
    if (cc->flags & C_INVALID) {
      c->flags |= C_UPDATE;
      (void)eval(cc, cc->exp);
    }
    c->flags &= ~C_UPDATE;
    return change_cell_value(c, cc->v);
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

CellList *add_cell_list(Cell *c, CellList *l)
{
  register CellList *first = l;
  
  if (!c) 
    return l;
  if (!l)
    return new_cell_list(c);

  while (l) {
    if (l->c == c)
      return(first);
    if (!l->next) {
      l->next = new_cell_list(c);
      return(first);
    }
    l = l->next;
  }
  return(first);	/* Unnecessary */
}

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

void add_dependencies(Cell *c, Exp *e, BOOLEAN mode)
{
  Cell *depc;
  Findex *f;
  int argc;
  Var *v;

  switch (e->type) {
  case CONST:
    return;
  case VAR:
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
  case FUN:
    f = ffind(e->u.f->fun);
    if (f->dep_fun) {
      (*f->dep_fun)(c, f->nargs, e->u.f->argv, mode);
    } else
      for (argc = 0; argc < f->nargs; argc++)
	add_dependencies(c, e->u.f->argv[argc], mode);
    break;
  case CELL:
    if ( !(depc = new_cell(c->t, cellrelative(e->u.r, c->where))))
      return;
    if (mode)
      depc->depend = add_cell_list(c, depc->depend);
    else 
      depc->depend = remove_cell_list(c, depc->depend);
    break;
  }
  return;
}

/*
 *	Update values of cells given a new assignment
 */


void add_to_update_list(Cell *c)
{
  cells_to_update = add_cell_list(c, cells_to_update);
}

void add_to_attach_list(Cell *c)
{
  cells_to_attach = add_cell_list(c, cells_to_attach);
}

/* Abolish all dependencies on a cell */
void detach_cell(CellRef ref, CellRef shift)
{
  register Cell *c;
  CellList *lst;

  if (!legal_ref(ref))
    return;
  c = THECELL(ref);
  if (c) {
   edit_from_cell(c, E_SHIFT, shift); 
   for (lst = c->depend; lst; lst = lst->next)
      add_to_attach_list(lst->c);
   free_cell_list(c->depend);
   c->depend = 0;
 }
}

/* Re-establish dependencies for a cell */
void attach_cell(Cell *c)
{
  if (c && c->exp) {
    add_dependencies(c, c->exp, TRUE);
  }  
}

/*      Do all the updates, and clear the update list
 */
void update_all_cells(void)
{
  CellList *lst = cells_to_update;

  while (lst) {
    eval(lst->c, lst->c->exp);
    lst = lst->next;
  }
  free_cell_list(cells_to_update);
  cells_to_update = 0;
}

void attach_all_cells(void)
{
  CellList *lst = cells_to_attach;

  while (lst) {
    attach_cell(lst->c);
    lst = lst->next;
  }
  free_cell_list(cells_to_attach);
  cells_to_attach = 0;
}

/* Detach all cells which depend on a range of cells
 * which is being moved
 */
void detach_all_cells(CellRef ref, int dir, CellRef change)
{
  CellRef shift;

  if (dir == SHIFT_DOWN)
    shift = cellmake(1,0);
  else
    shift = cellmake(0,1);

  while (legal_ref(ref)) {
    detach_cell(ref, change);
    ref = cellsum(ref, shift);
  }
}

/* 	Find all the cells which may change
 *	and label the cells as *flag*
 *	return the no. of cells which may change
 */
int propagate_from_cell(Cell *cell, INT16 flag)
{
  int ndeps = 0;
  CellList *d = cell->depend;
  
  if (cell->flags & flag)
    return 0;
  cell->flags |= flag;
  ndeps++;
  
  if (!d)  {
    add_to_update_list(cell);
    return(0);
  }
  while (d) {
    ndeps += propagate_from_cell(d->c, flag);
    d = d->next;
  }
  return(ndeps);
}

/* DEBUGGGING */
void print_explist(CellList *elist)
{
  for (; elist; elist = elist->next)
    printf("%s\n", decompile_cell(elist->c));
}

/* \endc */
