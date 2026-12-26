/* %Z%%M% %I% %G% Tim Niblett */

#include <stdio.h>
#include <malloc.h>
#include "spread.h"
#include "cell.h"


Table *new_table(char *name, INT16 nrows, INT16 ncols)
{
  Table *new = (Table *)ALLOC(sizeof(Table));
  register INT16 i, j;
  
  new->name = name;
  new->nrows = nrows;
  new->ncols = ncols;
  new->maxr = new->maxc = 0;
  new->tbl = (Cell ***)ALLOC((nrows*sizeof(Cell **)));
  for (i = 0; i < nrows; i++) {
    new->tbl[i] = (Cell **)ALLOC((sizeof(Cell *) * ncols));
    for (j = 0; j < ncols; j++)
      new->tbl[i][j] = 0;
  }
  for (i = 0; i < nrows; i++)
    new->rowformats[i] = 0;
  for (i = 0; i < ncols; i++)
    new->colformats[i] = 0;
  hash_init(&new->names);
  return((Table *)hash_intern(tables, name, new));
}

void visit_table(char *name)
{
  Table *t;

  if (t = (Table *)hash_intern(tables, name, 0)) {
    update_all_cells();
    main_table = t;
  }
}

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
  v->where = r;
  v->flags = C_CHANGED;
  return(TABLE(sheet, r) = v);
}

