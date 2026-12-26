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
  
  buf[9] = '\0';
  if (!n) {
    buf[i] = '`';
    return buf+i;
  } else {
    n--;
    while (n>25) {
      buf[i--] = n % 25 + 'a';
      n = n/26;
    }
  }
  buf[i] = n%25 + 'a';
  return(buf+i);
}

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

char *decompile_cell(Cell *cell)
{
  static char buf[30];
  
  if (!cell)	
    sprintf(buf, "<#N/A>");
  else if (cell->v.type == V_ERR)
    sprintf(buf, "<#N/A>");
  else
    sprintf(buf, decompile_ref(cell->where));
  return(buf);	
}

char *decompile_exp(Cell *c, Exp *e, int buflim)
{
  static char buf[2048];
  
  if (2048 - buflim < 128)
    return "<EXPRESSION-TOO-LARGE>";

  if (!e) {
    sprintf(buf+buflim, "%s", "<E_NULL>");
    return(buf);
  }
  if (e->type == CONST) {
    sprintf(buf + buflim, "%s", string_value(e->u.v));
    return(buf);
  }
  if (e->type == VAR) {
    Var *v = e->u.c.var;
    CellRef off = e->u.c.off;

    sprintf(buf+buflim, "(! %s", v->name);
    buflim = strlen(buf);
    if (off.row != 0 || off.col != 0)
      sprintf(buf+buflim, " @ %s)", decompile_ref(off));
    else
      buf[buflim++] = ')';
    return(buf);
  }
  if (e->type == CELL) {
    sprintf(buf+buflim, "%s", 
	    decompile_ref(cellrelative(e->u.r, c->where)));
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
    printf("<C_ERR>");
    return;
  } else if (!TABLE(main_table, ref)) {
    printf("<C_NULL>");
  } else {
    printf("%s = %s", 
	   decompile_ref(ref),
	   string_value(TABLE(main_table, ref)->v));
    printf(" <%s>\n", decompile_exp(TABLE(main_table, ref), 
				    TABLE(main_table, ref)->exp, 0));
  }
}
