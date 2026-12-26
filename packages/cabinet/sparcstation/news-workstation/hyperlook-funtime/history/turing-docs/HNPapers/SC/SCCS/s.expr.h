h00036
s 00000/00000/00014
d D 1.4 91/06/12 19:40:01 tim 4 3
c Graphical version w/ multiple sheets and vars
e
s 00001/00000/00013
d D 1.3 91/06/03 12:12:07 tim 3 2
c Graphical working version w/ references
e
s 00001/00000/00012
d D 1.2 91/05/14 23:30:20 tim 2 1
c First graphics version
e
s 00012/00000/00000
d D 1.1 91/05/12 12:12:59 tim 1 0
c date and time created 91/05/12 12:12:59 by tim
e
u
U
f e 0
t
T
I 1
/* %Z%%M% %I% %G% Tim NIblett */

I 2
extern Exp *new_exp();
E 2
extern Exp *expr(char *name, Exp **argv);
extern Exp **epair(Exp *e1, Exp *e2);
extern Exp **eadd(Exp **list, Exp *el);
extern Exp **elist(Exp *e1);
extern Exp *sexp(char *s);
extern Exp *vexp(CellRef ref);
I 3
extern Exp *aexp(char *name, CellRef offset);
E 3
extern Exp *nexp(FLOAT d);
extern int constant_exp(Exp *e);
extern void clear_expression(Exp *e);
extern Exp *copy_expr(int drow, int dcol, Exp *e);
E 1
