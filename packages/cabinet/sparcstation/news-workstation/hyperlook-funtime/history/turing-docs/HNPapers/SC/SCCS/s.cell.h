h50113
s 00000/00000/00011
d D 1.4 91/06/12 19:39:57 tim 4 3
c Graphical version w/ multiple sheets and vars
e
s 00002/00001/00009
d D 1.3 91/06/03 12:12:03 tim 3 2
c Graphical working version w/ references
e
s 00000/00000/00010
d D 1.2 91/05/14 23:30:16 tim 2 1
c First graphics version
e
s 00010/00000/00000
d D 1.1 91/05/12 12:12:56 tim 1 0
c date and time created 91/05/12 12:12:56 by tim
e
u
U
f e 0
t
T
I 1
/* %Z%%M% %I% %G% Tim NIblett */

D 3
extern Table *new_table(INT16 nrows, INT16 ncols);
E 3
I 3
extern Table *new_table(char *name, INT16 nrows, INT16 ncols);
E 3
extern void free_table(Table *c);
extern Cell *new_cell(Table *sheet, CellRef r);
I 3
extern void visit_table(char *name);
E 3





E 1
