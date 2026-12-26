h16079
s 00000/00000/00014
d D 1.4 91/06/12 19:39:56 tim 4 3
c Graphical version w/ multiple sheets and vars
e
s 00003/00000/00011
d D 1.3 91/06/03 12:12:02 tim 3 2
c Graphical working version w/ references
e
s 00003/00001/00008
d D 1.2 91/05/14 23:30:15 tim 2 1
c First graphics version
e
s 00009/00000/00000
d D 1.1 91/05/12 12:12:55 tim 1 0
c date and time created 91/05/12 12:12:55 by tim
e
u
U
f e 0
t
T
I 1
/* %Z%%M% %I% %G% Tim NIblett */

extern CellRef cellref(char *s);
extern void organise(INT16 *srow, INT16 *scol, INT16 *erow, INT16 *ecol);
extern BOOLEAN legal_ref(CellRef ref);
extern CellRef cellmake(INT16 row, INT16 col);
extern CellRef celldiff(CellRef a, CellRef b);
extern CellRef cellsum(CellRef a, CellRef b);
D 2
extern void make_relative(CellRef ref, Exp *e);
E 2
I 2
extern BOOLEAN cellsame(CellRef a, CellRef b);
extern Exp *rel(CellRef ref, Exp *e);
extern BOOLEAN cellcame(CellRef a, CellRef b);
I 3
extern CellRef cellrelative(CellRef source, CellRef where);
extern CellRef cellnum(CellRef source);
extern CellRef cellr(CellRef source);
E 3
E 2
E 1
