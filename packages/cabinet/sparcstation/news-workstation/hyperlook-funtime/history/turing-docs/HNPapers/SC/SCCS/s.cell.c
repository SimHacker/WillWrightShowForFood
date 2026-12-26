h14769
s 00000/00000/00075
d D 1.4 91/06/12 19:39:43 tim 4 3
c Graphical version w/ multiple sheets and vars
e
s 00019/00005/00056
d D 1.3 91/06/03 12:11:49 tim 3 2
c Graphical working version w/ references
e
s 00001/00001/00060
d D 1.2 91/05/14 23:30:03 tim 2 1
c First graphics version
e
s 00061/00000/00000
d D 1.1 91/05/12 12:12:45 tim 1 0
c date and time created 91/05/12 12:12:45 by tim
e
u
U
f e 0
t
T
I 1
D 3
/* %Z%%M% %I% %G% Tim NIblett */
E 3
I 3
/* %Z%%M% %I% %G% Tim Niblett */
E 3

#include <stdio.h>
#include <malloc.h>
#include "spread.h"
#include "cell.h"


D 3
Table *new_table(INT16 nrows, INT16 ncols)
E 3
I 3
Table *new_table(char *name, INT16 nrows, INT16 ncols)
E 3
{
  Table *new = (Table *)ALLOC(sizeof(Table));
  register INT16 i, j;
  
I 3
  new->name = name;
E 3
  new->nrows = nrows;
  new->ncols = ncols;
  new->maxr = new->maxc = 0;
D 3
  new->format = 0;
E 3
  new->tbl = (Cell ***)ALLOC((nrows*sizeof(Cell **)));
  for (i = 0; i < nrows; i++) {
    new->tbl[i] = (Cell **)ALLOC((sizeof(Cell *) * ncols));
    for (j = 0; j < ncols; j++)
      new->tbl[i][j] = 0;
  }
D 3
  return(new);
E 3
I 3
  for (i = 0; i < nrows; i++)
    new->rowformats[i] = 0;
  for (i = 0; i < ncols; i++)
    new->colformats[i] = 0;
  hash_init(&new->names);
  return((Table *)hash_intern(tables, name, new));
E 3
}

I 3
void visit_table(char *name)
{
  Table *t;

  if (t = (Table *)hash_intern(tables, name, 0)) {
    update_all_cells();
    main_table = t;
  }
}

E 3
void free_table(Table *c)
{
  register INT16 i;
  
  for (i = 0; i < c->nrows; i++)
    FREE(c->tbl[i]);
  FREE(c->tbl);
  FREE(c);
}

/*	Create a new variable location
 */
Cell *new_cell(Table *sheet, CellRef r)
{
  Cell *v;
  
  if (!legal_ref(r))
    return (Cell *)0;

  if (TABLE(sheet, r))
    return(TABLE(sheet, r));
  v  = (Cell *)ALLOC(sizeof(Cell));

  v->v.type = V_NULL;
  v->v.v.n = 0.0;
  v->format = 0;
  v->exp = 0;
  v->depend = 0;
  v->t = sheet;
D 3
  v->id = (Var *)0;
E 3
  v->where = r;
D 2
  v->flags = 0;
E 2
I 2
  v->flags = C_CHANGED;
E 2
  return(TABLE(sheet, r) = v);
}

E 1
