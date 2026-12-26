h57604
s 00000/00000/00010
d D 1.4 91/06/12 19:40:00 tim 4 3
c Graphical version w/ multiple sheets and vars
e
s 00001/00000/00009
d D 1.3 91/06/03 12:12:06 tim 3 2
c Graphical working version w/ references
e
s 00000/00000/00009
d D 1.2 91/05/14 23:30:19 tim 2 1
c First graphics version
e
s 00009/00000/00000
d D 1.1 91/05/12 12:12:58 tim 1 0
c date and time created 91/05/12 12:12:58 by tim
e
u
U
f e 0
t
T
I 1
/* %Z%%M% %I% %G% Tim NIblett */


extern Value eval(Cell *c, Exp *e);
extern CellList *add_cell_list(Cell *c, CellList *l);
extern CellList *remove_cell_list(Cell *c, CellList *l);
extern void add_dependencies(Cell *c, Exp *e, BOOLEAN mode);
extern int propagate_from_cell(Cell *cell);
extern int update_from_cell(Cell *c);
I 3
extern void update_all_cells();
E 3
E 1
