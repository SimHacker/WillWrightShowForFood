/* %Z%%M% %I% %G% Tim NIblett */

extern Table *new_table(char *name, INT16 nrows, INT16 ncols);
extern void free_table(Table *c);
extern Cell *new_cell(Table *sheet, CellRef r);
extern void visit_table(char *name);





