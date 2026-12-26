h26102
s 00000/00000/00146
d D 1.4 91/06/12 19:39:44 tim 4 3
c Graphical version w/ multiple sheets and vars
e
s 00034/00006/00112
d D 1.3 91/06/03 12:11:50 tim 3 2
c Graphical working version w/ references
e
s 00013/00006/00105
d D 1.2 91/05/14 23:30:04 tim 2 1
c First graphics version
e
s 00111/00000/00000
d D 1.1 91/05/12 12:12:46 tim 1 0
c date and time created 91/05/12 12:12:46 by tim
e
u
U
f e 0
t
T
I 1
/* %Z%%M% %I% %G% Tim NIblett */

#include <stdio.h>
#include <strings.h>
#include "spread.h"
#include "funcs.h"
#include "values.h"
#include "blocks.h"

/*	Decompile a variable into an assignment
 */


/*	Print a column no. as a string [a-z]*
 *	DONT rely on result being available forever!!
 */
char *coltoa(INT16 n)
{
  static char buf[10];
  int i = 8;
  
I 3
  buf[9] = '\0';
E 3
D 2
  buf[9] = '\0';
  while (n>25) {
    buf[i--] = n % 25 + 'a';
    n = n/26;
E 2
I 2
  if (!n) {
    buf[i] = '`';
    return buf+i;
  } else {
    n--;
D 3
    buf[9] = '\0';
E 3
    while (n>25) {
      buf[i--] = n % 25 + 'a';
      n = n/26;
    }
E 2
  }
  buf[i] = n%25 + 'a';
  return(buf+i);
D 2
  
E 2
}

I 3
char *decompile_ref(CellRef ref)
{
  static char buf[30];
  int buflim = 0;

  if (!legal_ref(ref))
    return "<?REF>";
  if (ref.arow)
    buf[buflim++] = '$';
  sprintf(buf+buflim, "%s", coltoa(ref.row));
  buflim = strlen(buf);
  if (ref.acol)
    buf[buflim++] = '$';
  sprintf(buf+buflim, "%hd", ref.col);
  return buf;
}

E 3
char *decompile_cell(Cell *cell)
{
  static char buf[30];
  
  if (!cell)	
    sprintf(buf, "<#N/A>");
  else if (cell->v.type == V_ERR)
    sprintf(buf, "<#N/A>");
  else
D 3
    sprintf(buf, "%s%hd", coltoa(cell->where.col), cell->where.row);
E 3
I 3
    sprintf(buf, decompile_ref(cell->where));
E 3
  return(buf);	
}

char *decompile_exp(Cell *c, Exp *e, int buflim)
{
  static char buf[2048];
  
I 3
  if (2048 - buflim < 128)
    return "<EXPRESSION-TOO-LARGE>";

E 3
  if (!e) {
    sprintf(buf+buflim, "%s", "<E_NULL>");
    return(buf);
  }
  if (e->type == CONST) {
    sprintf(buf + buflim, "%s", string_value(e->u.v));
    return(buf);
  }
  if (e->type == VAR) {
D 3
    sprintf(buf+buflim, "#<VARS??>");
E 3
I 3
    Var *v = e->u.c.var;
    CellRef off = e->u.c.off;

    sprintf(buf+buflim, "(! %s", v->name);
    buflim = strlen(buf);
    if (off.row != 0 || off.col != 0)
      sprintf(buf+buflim, " @ %s)", decompile_ref(off));
    else
      buf[buflim++] = ')';
E 3
    return(buf);
  }
  if (e->type == CELL) {
    sprintf(buf+buflim, "%s", 
D 3
	    decompile_cell(TABLE(c->t, cellsum(e->u.r, c->where))));
E 3
I 3
	    decompile_ref(cellrelative(e->u.r, c->where)));
E 3
    return(buf);
  }
  assert(e->type == FUN && e->u.f != 0)
    if (e->u.f->fun) {
      Findex *f = ffind(e->u.f->fun);
      register int i = 0;
      
      if (f->binop) {
	buf[buflim++] = '(';
	(void) decompile_exp(c, e->u.f->argv[0], buflim);
	buflim = strlen(buf);
	sprintf(buf+buflim, ") %s (", f->name);
	buflim = strlen(buf);
	(void) decompile_exp(c, (e->u.f)->argv[1], buflim);
	buflim = strlen(buf);
	buf[buflim++] = ')'; buf[buflim] = '\0';
      }
      else {
	sprintf(buf+buflim, "%s(", f->name);
	buflim = strlen(buf);
	for (i = 0; i < f->nargs-1; i++) {
	  (void) decompile_exp(c, e->u.f->argv[i], buflim);
	  buflim = strlen(buf);
	  sprintf(buf+buflim, "%s", ", ");
	  buflim = strlen(buf);
	}
	(void) decompile_exp(c, e->u.f->argv[f->nargs-1], buflim);
	buflim = strlen(buf);
	sprintf(buf+buflim, "%s", ")");
	buflim = strlen(buf);
      }
    }
  return(buf);
}

void print_value(CellRef ref)
{
  if (!legal_ref(ref)) {
D 2
    printf("<ERR>\n");
E 2
I 2
    printf("<C_ERR>");
E 2
    return;
I 2
  } else if (!TABLE(main_table, ref)) {
    printf("<C_NULL>");
E 2
  } else {
D 3
    printf("%s%hd = %s", 
	   coltoa(ref.col), ref.row,
E 3
I 3
    printf("%s = %s", 
	   decompile_ref(ref),
E 3
	   string_value(TABLE(main_table, ref)->v));
    printf(" <%s>\n", decompile_exp(TABLE(main_table, ref), 
				    TABLE(main_table, ref)->exp, 0));
  }
}
E 1
