h27803
s 00000/00000/00111
d D 1.4 91/06/12 19:39:51 tim 4 3
c Graphical version w/ multiple sheets and vars
e
s 00081/00040/00030
d D 1.3 91/06/03 12:11:57 tim 3 2
c Graphical working version w/ references
e
s 00000/00000/00070
d D 1.2 91/05/14 23:30:10 tim 2 1
c First graphics version
e
s 00070/00000/00000
d D 1.1 91/05/12 12:12:51 tim 1 0
c date and time created 91/05/12 12:12:51 by tim
e
u
U
f e 0
t
T
I 1
/* %Z%%M% %I% %G% Tim NIblett */

#include <stdio.h>
#include "spread.h"
#include "decompile.h"
#include "expr.h"
#include "blocks.h"
I 3
#include "hash.h"
#include "cell.h"
E 3

extern int yyparse(void);
extern int getline(FILE *fp, char line[], int lim);


extern char line[];
extern int linelim;

int fileio = 0;

D 3
void readfile(char *filename)
E 3
I 3
void format_cell(CellRef ref, char *format)
E 3
{
D 3
	FILE *fp;
	int len;
	INT16 row, col;
E 3
I 3
  if (ref.row == 0) {
    if (ref.col > 0 && ref.col < MAXC)
      main_table->colformats[ref.col] = (short)atoi(format);
  }
  else if (ref.col == 0) {
    if (ref.row > 0 && ref.row < MAXR)
      main_table->rowformats[ref.row] = (short)atoi(format);
  }
  else if (legal_ref(ref))
    new_cell(main_table, ref)->format = format;
}
E 3

D 3
	if (!(fp = fopen(filename, "r"))) {
		perror("fopen");
		return;
	}

	for (row = 1; row < MAXR; row++)
		for (col = 1; col < MAXC; col++)
			if (TABLE(main_table, cellmake(row, col)))
				TABLE(main_table, cellmake(row, col)) = 0;
	fileio = 1;
	while ((len = getline(fp, line, MAXLINE)) != EOF) {
		if (len == MAXLINE)
			continue; /* Overflow line */
		linelim = 0;
		yyparse();
	}
	fclose(fp);
E 3
I 3
void readfile(char *filename)
{
  FILE *fp;
  int len;
  INT16 row, col;
  
  if (!(fp = fopen(filename, "r"))) {
    perror("fopen");
    return;
  }
  
  tables = 0;
  hash_init(&tables);
  fileio = 1;
  while ((len = getline(fp, line, MAXLINE)) != EOF) {
    if (len == MAXLINE)
      continue; /* Overflow line */
    linelim = 0;
    yyparse();
  }
  fclose(fp);
  update_all_cells();
E 3
}

void write_cell(FILE *fp, Cell *cell)
{
D 3
	Var *var;
E 3
I 3
  Var *var;
  
  if (!cell || !cell->exp)
    return;
  fprintf(fp, "%s = ", decompile_cell(cell));
  
  /* Now the expression */
  fprintf(fp, "%s;\n", decompile_exp(cell, cell->exp, 0));
E 3

D 3
	if (!cell || !cell->exp)
		return;
	fprintf(fp, "%s = ", decompile_cell(cell));
E 3
I 3
  /* Now the format */
  if ((char *)cell->format)
    fprintf(fp, "format %s \"%s\";\n", decompile_cell(cell), (char *)cell->format);
}
E 3

D 3
	/* Now the expression */
	fprintf(fp, "%s;\n", decompile_exp(cell, cell->exp, 0));
E 3
I 3
void write_table(FILE *fp, Table *table)
{
  register Cell *cell;
  register INT16 r, c;
  
  fprintf(fp, "create %s;\nvisit  %s;\n", table->name, table->name);
  
  for (r = 0; r < MAXR; r++)
    for (c = 0; c < MAXC; c++) 
      if ((cell = TABLE(table, cellmake(r, c))) && cell->exp) 
	write_cell(fp, cell);
  for (r = 0; r < MAXR; r++)
    if (table->rowformats[r])
      fprintf(fp, "format %s \"%d\";\n", decompile_ref(cellmake(r,0)), table->rowformats[r]);
  for (c = 0; c < MAXC; c++)
    if (table->colformats[c])
      fprintf(fp, "format %s \"%d\";\n", decompile_ref(cellmake(0,c)), table->colformats[c]);
E 3
}

void writefile(char *filename, Table *table)
{
D 3
	FILE *fp;
	register Cell *cell;
	register INT16 r, c;

	if (!(fp = fopen(filename, "w"))) {
		perror("fopen");
		return;
	}
	for (r = 0; r < MAXR; r++)
		for (c = 0; c < MAXC; c++) 
			if ((cell = TABLE(table, cellmake(r, c))) && cell->exp) 
				write_cell(fp, cell);
	fclose(fp);
E 3
I 3
  FILE *fp;
  hash_entry *hindex;
  INT16 bucket;
  void write_table();
  
  if (!(fp = fopen(filename, "w"))) {
    perror("fopen");
    return;
  }
  for(bucket = 0; bucket < HASHSIZE; bucket++) {
    if (tables[bucket]) {
      for (hindex = tables[bucket]; hindex; hindex = hindex->link)
	write_table(fp, (Table *)hindex->object);
    }
  }
  fclose(fp);
E 3
}
E 1
