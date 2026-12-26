/* %Z%%M% %I% %G% Tim Niblett */

#include <stdio.h>
#include <hypernews.h>
#include <cdisp.h>
#include "spread.h"
#include "blocks.h"
#include "values.h"
#include "cell.h"
#include "decompile.h"

extern int linelim;

#define ROWFORMATS main_table->rowformats
#define COLFORMATS main_table->colformats
static short rowformats[MAXR];
static short colformats [MAXC];
static int  sel[4];
static hn_any *info_line, *file_line;

/*
 *
 */
void set_info_line(char *s)
{
  hn_send(info_line, "SetValue", hn_new_array(hn_new_string(s), (hn_any *)0));
}


/* Return the format string of a marginal cell.
 * If the row is 0, we mean the column and vice-versa
 */
char *hss_get_margin_format_fun(row, col)
     int row, col;
{
  static char myint[10];
  
  if (row == 0) {
    if (COLFORMATS[col] == 0)
      return "0";
    else
      return sprintf(myint, "%d", COLFORMATS[col]);
  } else if (col == 0) {
    if (ROWFORMATS[row] == 0)
      return "0";
    else
      return sprintf(myint, "%d", ROWFORMATS[row]);
  } else 
    return "0";
}

/*
 * Remember the margin format somewhere
 */
void hss_set_margin_format_fun(r, c, rw, cw)
     int r, c, rw, cw;
{
  ROWFORMATS[r] = rw;
  COLFORMATS[c] = cw;
}

/*
 * Get the value of a cell
 */
char *hss_get_value_fun(row, col)
     int row, col;
{
  static char *buf[10];
  
  if (col == 0 && row == 0)
    return "";
  else if (col == 0)
    return (char *)coltoa(row);
  else if (row == 0)
    return sprintf(buf, "%hd", (INT16)col);
  else if (THECELL(cellmake((INT16)row, (INT16)col)))
    return unquoted_string_value(THECELL(cellmake(row, col))->v);
  else return ""; 
}

/* Remember the format of a cell */
void hss_set_format_fun(row, col, format)
int row, col;
char *format;
{ 
  new_cell(main_table,
	   cellmake(row, col))->format = format; 
}

/* Provide the format of a cell */
char *hss_get_format_fun(row, col)
int row, col;
{
  Cell *c;
  if ((c = THECELL(cellmake(row,col))) && (char *)c->format )
    return (char *)c->format;
  else return "d";
}

void g_update()
{
  INT16 row, col;
  Cell ***tbl = main_table->tbl;
  register Cell *c;
		  
  update_all_cells();
  for (row = 0; row < MAXR; row++) for (col = 0; col < MAXC; col++) {
    if (c = tbl[row][col]) {
      if (c->flags & C_CHANGED) {
	c->flags &= ~C_CHANGED;
	show_cell(row, col);
      }
    }
  }
}
     
/* Record selections for hss_EditAct functions */
void hss_EditAct_fun(string)
char *string;
{
  INT16 row, col, i, j, nr, nc;
  static int cp[4] = {-1,0,0,0}; static int copied = FALSE;
  
  fprintf(stderr, "# edit: %s [%d,%d,%d,%d]\n", string,
	  sel[0], sel[1], sel[2], sel[3]);
					       
  if (!strcmp(string, "Copy")) {
    for (i = 0; i < 4; i++) cp[i] = sel[i];
    return;
  }
  if (!strcmp(string, "Paste")) {
    if (cp[0] == -1)
      return;
    if ((nr = sel[2]-sel[0]) == cp[2] - cp[0] && (nc = sel[3]-sel[1]) == cp[3]-cp[1]) {
      for (i = 0; i <= nr; i++)
 	for (j = 0; j <= nc; j++) {
	  sprintf(line, "copy %s%hd ", coltoa(cp[0]+i), (INT16)cp[1]+j);
	  sprintf(line+strlen(line), "%s%hd;", coltoa(sel[0]+i), (INT16)sel[1]+j);
	  linelim = 0;
	  fprintf(stderr, "%s\n", line);
	  yyparse();
	  g_update();
 	}
    }
    return;
  }
  if (!strcmp(string, "Insert")) {
    for (row = sel[0]; row <= sel[2]; row++)
      for (col = sel[1]; col <= sel[3]; col++) {
	sprintf(line, "insert %s%hd;", coltoa(row), (INT16)col);
	linelim = 0;
 	fprintf(stderr, "%s\n", line);
 	yyparse();
      }
    g_update();
  }
  if (!strcmp(string, "Delete")) {
    for (row = sel[0]; row <= sel[2]; row++)
      for (col = sel[1]; col <= sel[3]; col++) {
	sprintf(line, "delete %s%hd;", coltoa(row), (INT16)col);
	fprintf(stderr, "%s\n", line); 	linelim = 0; 	yyparse();
	g_update();
      }
  }
  if (!strcmp(string, "Save")) {
    char *fname = hn_get(file_line, "Value")->u.array.argv[0]->u.string;
    if (fname) {
      writefile(fname, main_table);
    }
    g_update();
  }
  if (!strcmp(string, "Open")) {
    char *fname = hn_get(file_line, "Value")->u.array.argv[0]->u.string;
    if (fname) {
      readfile(fname, main_table); 
      init_sheet();
    }
    g_update();
  }
}

/* Remember the selection */
void hss_Select_fun(s0, s1, s2, s3)
int s0, s1, s2, s3;
{ 
  Cell *c;

  sel[0] = s0; sel[1] = s1; sel[2] = s2; sel[3] = s3;
  if ((c = TABLE(main_table, cellmake(s0,s1))) && c->exp)
    set_info_line(decompile_exp(c, c->exp, 0));
}

/* What to do when a user enters a value */
void hss_Entry_fun(char *value, int row, int col)
{
  char *message;
  Cell *c;

  if (value[0] == '=') {
    sprintf(line, "let %s%hd %s;", coltoa(row), (INT16)col,
	    value);
    fprintf(stderr, "let %s%hd%s;\n", coltoa(row), (INT16)col, value);
  }
  else {
    sprintf(line, "%s%hd = \"%s\";", coltoa(row), (INT16)col, value);
    fprintf(stderr, "%s%hd = \"%s\";", coltoa(row), (INT16)col, value);
  }
  linelim = 0;
  yyparse();
  g_update();
  if ((c = TABLE(main_table, cellmake(row,col))) && c->exp)
    set_info_line(decompile_exp(c, c->exp, 0));
}

void graph_main()
{
  int r, c;
  
  /* Inititialisation functions */
  for (r = 0; r < MAXR; r++)
    ROWFORMATS[r] = 0;
  for (c = 0; c < MAXC; c++)
    COLFORMATS[c] = 0;
  for (c = 0; c < 4; c++)
    sel[c] = 0;
  
  /* You MUST do this initialisation of the spreadsheet functions */
  hss_default_funcs();
  
  /* Here are the function overrides, functions defined above */
  hss_Entry = hss_Entry_fun;
  hss_EditAct = hss_EditAct_fun;
  hss_Select = hss_Select_fun;
  hss_get_value = hss_get_value_fun;
  hss_get_margin_format = hss_get_margin_format_fun;
  hss_set_margin_format = hss_set_margin_format_fun;
  hss_get_format = hss_get_format_fun;
  hss_set_format = hss_set_format_fun;
  
  /* Main loop of the spreadsheet */
  if (!hn_start("spread"))
    exit(1);
  (void)hss_init("pdt", "pdtb", MAXR, MAXC);
  info_line = hn_new_object("pdt", hn_EditText, "line");
  file_line = hn_new_object("pdt", hn_EditText, "file");
  hn_listen(hn_forever);
  exit(0);
}
