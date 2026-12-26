/* %Z%%M% %I% %G% Tim NIblett */

extern Exp *new_exp();
extern Exp *expr(char *name, Exp **argv);
extern Exp **epair(Exp *e1, Exp *e2);
extern Exp **eadd(Exp **list, Exp *el);
extern Exp **elist(Exp *e1);
extern Exp *sexp(char *s);
extern Exp *vexp(CellRef ref);
extern Exp *aexp(char *name, CellRef offset);
extern Exp *nexp(FLOAT d);
extern int constant_exp(Exp *e);
extern void clear_expression(Exp *e);
extern Exp *copy_expr(int drow, int dcol, Exp *e);
