/* %Z%%M% %I% %G% Tim NIblett */

#include <stdio.h>
#include "spread.h"
#include "decompile.h"
#include "expr.h"
#include "blocks.h"
#include "hash.h"
#include "cell.h"

extern int yyparse(void);
extern int getline(FILE *fp, char line[], int lim);


extern char line[];
extern int linelim;

int fileio = 0;

void format_cell(CellRef ref, char *format)
{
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
}

void write_cell(FILE *fp, Cell *cell)
{
  Var *var;
  
  if (!cell || !cell->exp)
    return;
  fprintf(fp, "%s = ", decompile_cell(cell));
  
  /* Now the expression */
  fprintf(fp, "%s;\n", decompile_exp(cell, cell->exp, 0));

  /* Now the format */
  if ((char *)cell->format)
    fprintf(fp, "format %s \"%s\";\n", decompile_cell(cell), (char *)cell->format);
}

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
}

void writefile(char *filename, Table *table)
{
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
}
