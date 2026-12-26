/* %Z%%M% %I% %G% Tim NIblett */

extern void copy_cell(CellRef from, CellRef to);
extern void delete_cells(CellRef ref, int dir);
extern void delete_cell(CellRef ref);
extern void insert_cells(CellRef ref, int dir);
extern BOOLEAN assign(CellRef ref, Exp *exp);
extern Var *new_var();
extern Exp *shift_exp(Exp *e, CellRef shift);
