h60820
s 00000/00000/00145
d D 1.4 91/06/12 19:39:42 tim 4 3
c Graphical version w/ multiple sheets and vars
e
s 00048/00026/00097
d D 1.3 91/06/03 12:11:48 tim 3 2
c Graphical working version w/ references
e
s 00020/00008/00103
d D 1.2 91/05/14 23:30:02 tim 2 1
c First graphics version
e
s 00111/00000/00000
d D 1.1 91/05/12 12:12:45 tim 1 0
c date and time created 91/05/12 12:12:45 by tim
e
u
U
f e 0
t
T
I 1
/* %Z%%M% %I% %G% Tim NIblett */

#include <stdio.h>
#include <ctype.h>
#include <strings.h>
#include <malloc.h>
#include "spread.h"
#include "blocks.h"
#include "expr.h"
#include "cell.h"


#define LL(c)	(isupper(c) ? tolower(c) : (c))
I 3
#define isrowchar(c) (isalpha(c) || (c) == '`')
E 3

D 3
/* The biggest 16bit cell is: crxo65534:crxo65534 */
static void findcell(char *str, register INT16 *row, register INT16 *col)
E 3
I 3
static void findcell(char *str, register INT16 *row, register INT16 *col,
		     register char *arow, register char *acol)
E 3
{
  register char *s, *s1;
D 3
  
  for (*col = SHORT_MAX, s = str ; isalpha(LL(*s)); s++)
D 2
    if (s == str)
      *col = (INT16)(*s-'a');
E 2
I 2
    if (s == str && *s && *(s+1) && isdigit(s[1]))
E 3
I 3

  *arow = *acol = (char)FALSE;
  if (*str == '$') {
    *acol = (char)TRUE;
    str++;
  }
  for (*col = SHORT_MAX, s = str ; isrowchar(LL(*s)); s++)
    if (s == str && *s && *(s+1) && (isdigit(s[1]) || s[1] == '$'))
E 3
      *col = (INT16)(LL(*s)-'`');
    else if (s == str)
      *col = (INT16)(LL(*s)-'a');
E 2
    else
D 2
      if (*col > (SHORT_MAX/26) - 1 || SHORT_MAX - *col*26 < *s -'a')
E 2
I 2
      if (*col > (SHORT_MAX/26) - 1 || SHORT_MAX - *col*26 < LL(*s) -'a')
E 2
	*col = SHORT_MAX;
      else 
D 2
	*col = (INT16)(26*(*col+1) + *s - 'a');
E 2
I 2
	*col = (INT16)(26*(*col+1) + LL(*s) - 'a');
D 3
  
E 3
I 3

E 3
E 2
  if (*s) 
I 3
    if (*s == '$') {
      *arow = (char)TRUE;
      s++;
    }
E 3
    for (s1 = s, *row = SHORT_MAX; isdigit(*s); s++) {
      if (s == s1)
	*row = (INT16)(*s -'0');
      else if (*row > (SHORT_MAX/10)  || SHORT_MAX - *row*10 < *s - '0')
	*row = SHORT_MAX;
      else	*row = *row*10 + *s - '0';
    }
  if (*s) {
    *row = SHORT_MAX; *col = SHORT_MAX;
  }
}

void organise(INT16 *srow, INT16 *scol, INT16 *erow, INT16 *ecol)
{
  register INT16 tmp;
  
  if (*srow > *erow) {
    tmp = *srow; *srow = *erow; *erow = tmp;
  }
  if (*scol > *ecol) {
    tmp = *scol; *scol = *ecol; *ecol = tmp;
  }
  assert(*srow <= *erow && *scol <= *ecol)
  }

BOOLEAN legal_ref(CellRef ref)
{
  return ref.row != SHORT_MAX && ref.col != SHORT_MAX
    && ref.row >= 0 && ref.col >= 0;
}

CellRef cellmake(INT16 row, INT16 col)
{
  CellRef c;
  
  c.row = row; c.col = col;
I 3
  c.arow = c.acol = (char)FALSE;
E 3
  return c;
}

I 3

E 3
CellRef cellref(char *s)
{
  CellRef tmp;
  
D 2
  findcell(s, &tmp.row, &tmp.col);
E 2
I 2
D 3
  findcell(s, &tmp.col, &tmp.row);
E 3
I 3
  findcell(s, &tmp.col, &tmp.row, &tmp.arow, &tmp.acol);
E 3
E 2
  return tmp;
}

CellRef celldiff(CellRef a, CellRef b)
{
  CellRef tmp;
  
  tmp.row = a.row - b.row;
  tmp.col = a.col - b.col;
I 3
  tmp.acol = tmp.arow = (char)FALSE;
E 3
  return tmp;
}

CellRef cellsum(CellRef a, CellRef b)
{
  CellRef tmp;
  
  tmp.row = a.row + b.row;
  tmp.col = a.col + b.col;
I 3
  tmp.acol = a.acol;
  tmp.arow = a.arow;
E 3
  return tmp;
}

D 2
void make_relative(CellRef ref, Exp *e)
E 2
I 2
BOOLEAN cellsame(CellRef a, CellRef b)
E 2
{
I 2
  return (a.row == b.row && a.col == b.col);
}

D 3
/*
 * Destructively make an expression relative to a cell
 */
Exp *rel(CellRef ref, Exp *e)
E 3
I 3

/* The sum of two nums, the first of which may be an address */
CellRef cellrelative(CellRef source, CellRef where)
E 3
{
E 2
D 3
  register int i;
E 3
I 3
  CellRef tmp;
E 3
  
D 2
  if (!e || !legal_ref(ref)) return;
E 2
I 2
D 3
  if (!e || !legal_ref(ref)) return e;
E 2
  
  switch (e->type) {
  case CONST:
  case VAR:
    break;
  case FUN:
    for (i=0; e->u.f->argv[i]; i++)
D 2
      make_relative(ref, e->u.f->argv[i]);
E 2
I 2
      rel(ref, e->u.f->argv[i]);
E 2
    break;
  case CELL:
    e->u.r = celldiff(e->u.r, ref);
  }
I 2
  return e;
E 3
I 3
  tmp.acol = source.acol;
  tmp.arow = source.arow;
  if (source.arow)
    tmp.row = source.row;
  else
    tmp.row = source.row + where.row;
  if (source.acol)
    tmp.col = source.col;
  else
    tmp.col = source.col + where.col;
  return tmp;
}

CellRef cellr(CellRef source)
{
  CellRef tmp;

  tmp.row = -source.row;
  tmp.col = -source.col;
  tmp.acol = source.acol;
  tmp.arow = source.arow;
  return tmp;
E 3
E 2
}
E 1
