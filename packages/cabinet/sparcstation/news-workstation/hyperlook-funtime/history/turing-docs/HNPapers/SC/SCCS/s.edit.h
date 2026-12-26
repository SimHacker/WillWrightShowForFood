h09491
s 00000/00000/00008
d D 1.4 91/06/12 19:39:59 tim 4 3
c Graphical version w/ multiple sheets and vars
e
s 00005/00004/00003
d D 1.3 91/06/03 12:12:05 tim 3 2
c Graphical working version w/ references
e
s 00002/00002/00005
d D 1.2 91/05/14 23:30:18 tim 2 1
c First graphics version
e
s 00007/00000/00000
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

extern void copy_cell(CellRef from, CellRef to);
D 2
extern int delete_cell(CellRef ref, int dir);
extern int insert_cells(CellRef ref, int dir);
E 2
I 2
D 3
extern void delete_cell(CellRef ref, int dir);
extern int insert_cell(CellRef ref, int dir);
E 2
extern BOOLEAN assign(Table *table, CellRef ref, Exp *exp);

E 3
I 3
extern void delete_cells(CellRef ref, int dir);
extern void insert_cells(CellRef ref, int dir);
extern BOOLEAN assign(CellRef ref, Exp *exp);
extern Var *new_var();
extern Exp *shift_exp(Exp *e, CellRef shift);
E 3
E 1
