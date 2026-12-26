h01322
s 00000/00000/00302
d D 1.4 91/06/12 19:39:45 tim 4 3
c Graphical version w/ multiple sheets and vars
e
s 00186/00137/00116
d D 1.3 91/06/03 12:11:51 tim 3 2
c Graphical working version w/ references
e
s 00191/00013/00062
d D 1.2 91/05/14 23:30:05 tim 2 1
c First graphics version
e
s 00075/00000/00000
d D 1.1 91/05/12 12:12:47 tim 1 0
c date and time created 91/05/12 12:12:47 by tim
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
#include "blocks.h"
#include "expr.h"
#include "values.h"
#include "eval.h"
#include "cell.h"
#include "decompile.h"
#include "funcs.h"
#include "edit.h"

I 3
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
    propagate_from_cell(c);
    edit_from_cell(c, E_DELETE, shift);
    remove_cell_list(c, c->depend);
    FREE(c);
    THECELL(ref) = 0;
    (TOUCHCELL(ref))->flags |= C_CHANGED;
  }
}

/* Standard copy */
E 3
void copy_cell(CellRef from, CellRef to) 
{
I 3
  register Cell *c;

E 3
  if (!legal_ref(from) || !legal_ref(to))
    return;
D 2

E 2
I 2
  
E 2
D 3
  if (THECELL(from) && assign(main_table, to, THECELL(from)->exp))
    THECELL(from)->exp->refcnt++;
E 3
I 3
  if ((c = THECELL(from)) && assign(to, c->exp))
    c->exp->refcnt++;
  else {
    delete_cell(to);
  }
E 3
}

D 2
/* Assume the cells are all on the main sheet */
/* Actually delete cells above */
int delete_cell(CellRef ref, int dir)
E 2
I 2
D 3
#define D_PAR 0
#define D_GEN 1

Exp *dup_expr(Exp *e, CellRef shift)
E 3
I 3
Exp *dup_exp(Exp *e)
E 3
E 2
{
D 2
	if (dir == SHIFT_DOWN) {
E 2
I 2
  Exp *dup;
  Exp **elist;
  int i;
E 2

D 2
	}
	if (dir == SHIFT_LEFT) {
E 2
I 2
  if (!e)
    return (Exp *)0;
E 2

D 2
	}
	return(0);
E 2
I 2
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
D 3
    dup->u.r = cellsum(e->u.r, shift);
E 3
I 3
    dup->u.r = e->u.r;
E 3
    break;
  case FUN:
    dup->u.f->fun = e->u.f->fun;
    dup->u.f->argc = e->u.f->argc;
    elist = (Exp **)ALLOC(sizeof(Exp *) * MAXARGS);
    for (i = 0; i < e->u.f->argc; i++)
D 3
      dup->u.f->argv[i] = dup_expr(e->u.f->argv[i], shift);
E 3
I 3
      dup->u.f->argv[i] = dup_exp(e->u.f->argv[i]);
E 3
    if (e->u.f->argc < MAXARGS)
      e->u.f->argv[e->u.f->argc] = (Exp *)0;
    break;
  }
  return dup;
E 2
}

D 3
/*
I 2
  Deletion and insertion involve recalculation of any formular
  which may refer to that cell --- possibly a lot of work
  */
static void edit_from_cell_exp(CellRef addr, Exp *e, int what, CellRef shift)
E 3
I 3
Exp *shift_exp(Exp *ee, CellRef shift)
E 3
{
D 3
  int argc;
  Findex *f;
E 3
I 3
  register int i;
  register Exp *e = ee;
E 3

I 3
  if (!e)
    return (Exp *)0;
  if (e->refcnt) {
    e = dup_exp(e);
  }
E 3
  switch (e->type) {
  case CONST:
  case VAR:
    break;
D 3
  case FUN:
    f = ffind(e->u.f->fun);
    for (argc = 0; argc < f->nargs; argc++)
      edit_from_cell_exp(addr, e->u.f->argv[argc], what, shift);
    break;
E 3
  case CELL:
D 3
    if (cellsame(e->u.r, addr))
      if (what == E_DELETE) {
	e->type = CONST;
	e->u.v = new_err_value();
      } else {
	e->u.r = cellsum(e->u.r, shift);
      }
E 3
I 3
    e->u.r = cellrelative(e->u.r, shift);
E 3
    break;
I 3
  case FUN:
    for (i = 0; i < e->u.f->argc; i++)
      shift_exp(e->u.f->argv[i], shift);
    break;
E 3
  }
I 3
  return e;
E 3
}

D 3
void edit_from_cell(Cell *c, int what, CellRef shift)
E 3
I 3
/* Move the cell with all its references
   The important thing is that the memory
   reference to the cell doesn't change.  This
   is necessary for references to external sheets
 */
void shift_cell(CellRef from, CellRef to)
E 3
{
D 3
  CellList *d;
  CellRef addr;
  Exp *e;
  Findex *f;
  int argc;
E 3
I 3
  Cell *toc = THECELL(to), *fromc = THECELL(from);
  BOOLEAN tochanged = FALSE;
E 3

D 3
  if (!c || !(c->depend)) return;
E 3
I 3
  if (!toc && !fromc) return;
  if (toc && (toc->flags) & C_CHANGED)
    tochanged = TRUE;
  delete_cell(to);
E 3

D 3
  d = c->depend;
  while (d) {
    addr = celldiff(d->c->where, c->where);
    e = d->c->exp;
    edit_from_cell_exp(addr, e, what, shift);
    d = d->next;
E 3
I 3
  if (fromc) {
    edit_from_cell(fromc, E_SHIFT, celldiff(to, from));
    fromc->where = to;
    fromc->exp = shift_exp(fromc->exp, celldiff(to, from));
    fromc->flags |= C_CHANGED;
    propagate_from_cell(fromc);
E 3
  }
I 3
  THECELL(to) = fromc;
  if (THECELL(from)) {
    THECELL(from) = 0;
    TOUCHCELL(from)->flags |= C_CHANGED;
  }
  if (tochanged)
    TOUCHCELL(to)->flags |= C_CHANGED;
E 3
}

D 3
void delete_cell(CellRef ref, int dir)
E 3
I 3
void delete_cells(CellRef ref, int dir)
E 3
{
D 3
  Cell *c, *shiftcell;
  CellRef shift;
E 3
I 3
  Cell *c;
  CellRef from, to;
E 3
  int row, col;
D 3

E 3
I 3
  
E 3
  if (!legal_ref(ref))
    return;
D 3
  if (c = TABLE(main_table, ref)) {/* If the cell is blank it isnt referenced */
    if (c->exp) {
      add_dependencies(c, c->exp, FALSE);
      clear_expression(c->exp);
    }
  }
  if (dir == SHIFT_DOWN) {
    shift = cellmake(-1, 0);
  }
  if (dir == SHIFT_LEFT) {
    shift = cellmake(0, -1);
  }
  /* Delete any ref. to the cell */
  edit_from_cell(c, E_DELETE, shift);
  TABLE(main_table, c->where) = 0;
  if (c->depend)
    remove_cell_list(c, c->depend);
E 3
I 3

  delete_cell(ref);
E 3
  /* Shift all the dependent cells and their formulae */
D 3
  if (dir == SHIFT_LEFT) {
    for (col = c->where.col+1; col < MAXC; col++)
      if (shiftcell = TABLE(main_table, cellmake(c->where.row, col))) {
	edit_from_cell(shiftcell, E_SHIFT, shift);
	TABLE(main_table, cellmake(c->where.row, col-1)) = shiftcell;
	TABLE(main_table, shiftcell->where) = 0;
	shiftcell->where = cellsum(shift, shiftcell->where);
      }
  }
  if (dir == SHIFT_DOWN) {
    for (row = c->where.row+1; row < MAXR; row++)
      if (shiftcell = TABLE(main_table, cellmake(row, c->where.col))) {
	edit_from_cell(shiftcell, E_SHIFT, shift);
	TABLE(main_table, cellmake(c->where.row-1, c->where.col)) = shiftcell;
	TABLE(main_table, shiftcell->where) = 0;
	shiftcell->where = cellsum(shift, shiftcell->where);
      }
  }
  FREE(c);
  return;
E 3
I 3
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
E 3
}

/*
E 2
 *	Insert cells above
 */
D 2
int insert_cells(CellRef ref, int dir)
E 2
I 2
D 3
int insert_cell(CellRef ref, int dir)
E 3
I 3
void insert_cells(CellRef ref, int dir)
E 3
E 2
{
I 2
  Cell *c, *shiftcell;
D 3
  CellRef shift;
E 3
I 3
  CellRef shift, from, to;
E 3
  int row, col;
E 2

I 2
  if (!legal_ref(ref))
    return;

D 3
  if (c = TABLE(main_table, ref)) {/* If the cell is blank it isnt referenced */
    if (c->exp) {
      add_dependencies(c, c->exp, FALSE);
      clear_expression(c->exp);
    }
  }

  if (dir == SHIFT_DOWN) {
    shift = cellmake(1, 0);
    /* Delete the cell that falls off the edge */
    if (c = TABLE(main_table, cellmake(MAXR-1, ref.col))) {
      if (c->exp) {
	add_dependencies(c, c->exp, FALSE);
	clear_expression(c->exp);
      }
      FREE(c);
    }
  }
  if (dir == SHIFT_LEFT) {
    shift = cellmake(0, 1);
    /* Delete the cell that falls off the edge */
    if (c = TABLE(main_table, cellmake(ref.col, MAXC-1))) {
      if (c->exp) {
	add_dependencies(c, c->exp, FALSE);
	clear_expression(c->exp);
      }
      FREE(c);
    }
  }
E 3
  /* Shift all the dependent cells and their formulae */
D 3
  if (dir == SHIFT_LEFT) {
    for (col = MAXC-1; col > c->where.col; col--)
      if (shiftcell = TABLE(main_table, cellmake(c->where.row, col))) {
	edit_from_cell(shiftcell, E_SHIFT, shift);
	TABLE(main_table, cellmake(c->where.row, col+1)) = shiftcell;
	TABLE(main_table, shiftcell->where) = 0;
	shiftcell->where = cellsum(shift, shiftcell->where);
      }
  }
  if (dir == SHIFT_DOWN) {
    for (row = MAXR-1; row > c->where.row; row--)
      if (shiftcell = TABLE(main_table, cellmake(row, c->where.col))) {
	edit_from_cell(shiftcell, E_SHIFT, shift);
	TABLE(main_table, cellmake(c->where.row+1, c->where.col)) = shiftcell;
	TABLE(main_table, shiftcell->where) = 0;
	shiftcell->where = cellsum(shift, shiftcell->where);
      }
  }
  FREE(c);
  return;
E 3
I 3
  if (dir == SHIFT_LEFT)
    for (col = MAXC-1; col > ref.col; col--)
      shift_cell(cellmake(ref.row, col-1), cellmake(ref.row, col));

  if (dir == SHIFT_DOWN)
    for (row = MAXR-1; row > ref.row; row--)
      shift_cell(cellmake(row-1, ref.col), cellmake(row, ref.col));
E 3
E 2
}

/*	Assign expression to cell or cell block
I 2
 *      Assumes that the experssion has been relativised
E 2
 */
D 3
BOOLEAN assign(Table *table, CellRef ref, Exp *exp)
E 3
I 3
BOOLEAN assign(CellRef ref, Exp *exp)
E 3
{
  Cell *c;
  CellList *list;
D 2

E 2
I 2
D 3
  
E 3
I 3
   
E 3
E 2
  if (!legal_ref(ref)) {
    clear_expression(exp);
    return FALSE;
  }
  if (!exp)
    return FALSE;
  
D 2
  make_relative(ref, exp);
E 2
D 3
  if (!(c = new_cell(table, ref)))
E 3
I 3
  if (!(c = TOUCHCELL(ref)))
E 3
    return FALSE;
  if (c->exp) {
    add_dependencies(c, c->exp, FALSE);
    clear_expression(c->exp);
  }
  c->exp = exp;
D 3
  exp->refcnt++;
E 3
I 2
  c->flags |= C_CHANGED;
E 2
  add_dependencies(c, c->exp, TRUE);
  propagate_from_cell(c);
D 3
  update_from_cell(c);
E 3
D 2

E 2
I 2
  
E 2
  return TRUE;
}

I 3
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
E 3
E 1
