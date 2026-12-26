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
#define isrowchar(c) (isalpha(c) || (c) == '`')

static void findcell(char *str, register INT16 *row, register INT16 *col,
		     register char *arow, register char *acol)
{
  register char *s, *s1;

  *arow = *acol = (char)FALSE;
  if (*str == '$') {
    *acol = (char)TRUE;
    str++;
  }
  for (*col = SHORT_MAX, s = str ; isrowchar(LL(*s)); s++)
    if (s == str && *s && *(s+1) && (isdigit(s[1]) || s[1] == '$'))
      *col = (INT16)(LL(*s)-'`');
    else if (s == str)
      *col = (INT16)(LL(*s)-'a');
    else
      if (*col > (SHORT_MAX/26) - 1 || SHORT_MAX - *col*26 < LL(*s) -'a')
	*col = SHORT_MAX;
      else 
	*col = (INT16)(26*(*col+1) + LL(*s) - 'a');

  if (*s) 
    if (*s == '$') {
      *arow = (char)TRUE;
      s++;
    }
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
    && ref.row >= 0 && ref.col >= 0 && ref.row < MAXR && ref.col < MAXC;
}

CellRef cellmake(INT16 row, INT16 col)
{
  CellRef c;
  
  c.row = row; c.col = col;
  c.arow = c.acol = (char)FALSE;
  return c;
}


CellRef cellref(char *s)
{
  CellRef tmp;
  
  findcell(s, &tmp.col, &tmp.row, &tmp.arow, &tmp.acol);
  return tmp;
}

CellRef celldiff(CellRef a, CellRef b)
{
  CellRef tmp;
  
  tmp.row = a.row - b.row;
  tmp.col = a.col - b.col;
  tmp.acol = tmp.arow = (char)FALSE;
  return tmp;
}

CellRef cellsum(CellRef a, CellRef b)
{
  CellRef tmp;
  
  tmp.row = a.row + b.row;
  tmp.col = a.col + b.col;
  tmp.acol = a.acol;
  tmp.arow = a.arow;
  return tmp;
}

BOOLEAN cellsame(CellRef a, CellRef b)
{
  return (a.row == b.row && a.col == b.col);
}


/* The sum of two nums, the first of which may be an address */
CellRef cellrelative(CellRef source, CellRef where)
{
  CellRef tmp;
  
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
}
