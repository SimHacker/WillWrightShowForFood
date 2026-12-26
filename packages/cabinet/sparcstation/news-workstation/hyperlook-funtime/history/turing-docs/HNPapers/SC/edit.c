/* %Z%%M% %I% %G% Tim NIblett */


#include <stdio.h>
#include <malloc.h>
#include "spread.h"
#include "blocks.h"
#include "expr.h"
#include "values.h"
#include "eval.h"
#include "cell.h"
#include "decompile.h"
#include "funcs.h"
#include "edit.h"

/*
  Deletion and insertion involve recalculation of any formular
  which may refer to that cell --- possibly a lot of work
  */
static Exp *edit_from_cell_exp(CellRef addr, Exp *e, int what, CellRef shift)
{
  int argc;
  Findex *f;

  switch (e->type) {
  case CONST:
  case VAR:
    break;
  case FUN:
    f = ffind(e->u.f->fun);
    for (argc = 0; argc < f->nargs; argc++)
      edit_from_cell_exp(addr, e->u.f->argv[argc], what, shift);
    break;
  case CELL:
    if (what == E_ALL) {
      e->u.r = cellsum(e->u.r, shift);
    } else 
      if (cellsame(e->u.r, addr))
	if (what == E_DELETE) {
	  e->type = CONST;
	  e->u.v = new_err_value();
	} else {
	  e->u.r = cellsum(e->u.r, shift);
	}
    break;
  }
  return e;
}

void edit_from_cell(Cell *c, int what, CellRef shift)
{
  CellList *d;
  CellRef addr;

  if (!c || !(c->depend)) return;

  d = c->depend;
  while (d) {
    addr = celldiff(c->where, d->c->where);
      d->c->exp = edit_from_cell_exp(addr, d->c->exp, what, shift);
    d = d->next;
  }
}

/* Completely abolish a cell and all references to it */
void delete_cell(CellRef ref)
{
  register Cell *c;
  CellRef shift = {0,0};

  if (!legal_ref(ref))
    return;
  c = THECELL(ref);
  if (c) {
    if (c->exp) {
      add_dependencies(c, c->exp, FALSE);
      clear_expression(c->exp);
    }
    propagate_from_cell(c, C_INVALID);
    edit_from_cell(c, E_DELETE, shift);
    FREE(c);
    THECELL(ref) = 0;
    (TOUCHCELL(ref))->flags |= C_CHANGED;
  }
}

/* Standard copy */
void copy_cell(CellRef from, CellRef to) 
{
  register Cell *c;

  if (!legal_ref(from) || !legal_ref(to))
    return;
  
  if ((c = THECELL(from)) && assign(to, c->exp))
    c->exp->refcnt++;
  else {
    delete_cell(to);
  }
}

Exp *dup_exp(Exp *e)
{
  Exp *dup;
  Exp **elist;
  int i;

  if (!e)
    return (Exp *)0;

  dup = new_exp();
  dup->type = e->type;
  switch (e->type) {
  case CONST:
    dup->u.v = e->u.v;
    break;
  case VAR:
    dup->u.c = e->u.c;
    break;
  case CELL:
    dup->u.r = e->u.r;
    break;
  case FUN:
    dup->u.f->fun = e->u.f->fun;
    dup->u.f->argc = e->u.f->argc;
    elist = (Exp **)ALLOC(sizeof(Exp *) * MAXARGS);
    for (i = 0; i < e->u.f->argc; i++)
      dup->u.f->argv[i] = dup_exp(e->u.f->argv[i]);
    if (e->u.f->argc < MAXARGS)
      e->u.f->argv[e->u.f->argc] = (Exp *)0;
    break;
  }
  return dup;
}

Exp *shift_exp(Exp *ee, CellRef shift)
{
  register int i;
  register Exp *e = ee;

  if (!e)
    return (Exp *)0;
  if (e->refcnt) {
    e = dup_exp(e);
  }
  switch (e->type) {
  case CONST:
  case VAR:
    break;
  case CELL:
    e->u.r = cellrelative(e->u.r, shift);
    break;
  case FUN:
    for (i = 0; i < e->u.f->argc; i++)
      shift_exp(e->u.f->argv[i], shift);
    break;
  }
  return e;
}

/* Move the cell with all its references
   The important thing is that the memory
   reference to the cell doesn't change.  This
   is necessary for references to external sheets
 */
void shift_cell(CellRef from, CellRef to)
{
  Cell *toc = THECELL(to), *fromc = THECELL(from);
  BOOLEAN tochanged = FALSE;

  if (!toc && !fromc) return;
  if (toc && (toc->flags) & C_CHANGED)
    tochanged = TRUE;
  delete_cell(to);

  if (fromc) {
    edit_from_cell(fromc, E_SHIFT, celldiff(to, from));
    fromc->where = to;
    fromc->exp = shift_exp(fromc->exp, celldiff(to, from));
    fromc->flags |= C_CHANGED;
  }
  THECELL(to) = fromc;
  if (THECELL(from)) {
    THECELL(from) = 0;
    TOUCHCELL(from)->flags |= C_CHANGED;
  }
  if (tochanged)
    TOUCHCELL(to)->flags |= C_CHANGED;
}

void delete_cells(CellRef ref, int dir)
{
  Cell *c;
  CellRef from, to;
  int row, col;
  CellRef change;

  if (!legal_ref(ref))
    return;

  delete_cell(ref);

  if (dir == SHIFT_LEFT)
    change = cellmake(0,-1);
  else
    change = cellmake(-1,0);
  detach_all_cells(ref, dir, change);

  /* Shift all the dependent cells and their formulae */
  if (dir == SHIFT_LEFT)
    for (col = ref.col; col < MAXC; col++) {
      from = cellmake(ref.row, col == MAXC-1 ? 0 : col+1);
      to = cellmake(ref.row, col);
      shift_cell(from, to);
    }
  if (dir == SHIFT_DOWN)
    for (row = ref.row; row < MAXR; row++) {
      from = cellmake(row == MAXR-1 ? 0: row+1, ref.col);
      to = cellmake(row, ref.col);
      shift_cell(from, to);
    }
  attach_all_cells();
}

/*
 *	Insert cells above
 */
void insert_cells(CellRef ref, int dir)
{
  Cell *c, *shiftcell;
  CellRef shift, from, to, change;
  int row, col;

  if (!legal_ref(ref))
    return;


  if (dir == SHIFT_LEFT)
    change = cellmake(0,1);
  else
    change = cellmake(1,0);
  detach_all_cells(ref, dir, change);
  /* Shift all the dependent cells and their formulae */
  if (dir == SHIFT_LEFT)
    for (col = MAXC-1; col > ref.col; col--)
      shift_cell(cellmake(ref.row, col-1), cellmake(ref.row, col));

  if (dir == SHIFT_DOWN)
    for (row = MAXR-1; row > ref.row; row--)
      shift_cell(cellmake(row-1, ref.col), cellmake(row, ref.col));
  attach_all_cells();
}

/*	Assign expression to cell or cell block
 *      Assumes that the experssion has been relativised
 */
BOOLEAN assign(CellRef ref, Exp *exp)
{
  Cell *c;
  CellList *list;
   
  if (!legal_ref(ref)) {
    clear_expression(exp);
    return FALSE;
  }
  if (!exp)
    return FALSE;
  
  if (!(c = TOUCHCELL(ref)))
    return FALSE;
  if (c->exp) {
    add_dependencies(c, c->exp, FALSE);
    clear_expression(c->exp);
  }
  c->exp = exp;
  c->flags |= C_CHANGED;
  add_dependencies(c, c->exp, TRUE);
  propagate_from_cell(c, C_INVALID);
  
  return TRUE;
}

Var *new_var(void)
{
  Var *v = (Var *)ALLOC(sizeof(Var));
  CellRef r = {0, 0};

  v->name = 0;
  v->t = 0;
  v->ref = r;
  v->depend = 0;
  return v;
}

BOOLEAN alias(char *name, char *sheet, CellRef ref)
{
  Table *t;

  if (sheet && !(t = (Table *)hash_intern(tables, sheet, 0)))
    return FALSE;
  if (!sheet)
    t = main_table;
  
  if ((Var *)hash_intern(t->names, name, 0)) { /* Name re-aliased */
    return TRUE;
  } else { /* New alias defined */
    Var *v = new_var();

    v->name = name;
    v->t = t;
    v->ref = ref;
    v->depend = 0;
    (void)hash_intern(t->names, name, v);
  }
  return TRUE;
}
