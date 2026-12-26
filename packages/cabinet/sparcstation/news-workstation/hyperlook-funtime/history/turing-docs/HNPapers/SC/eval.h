/* %Z%%M% %I% %G% Tim Niblett */


extern Value eval(Cell *c, Exp *e);
extern CellList *add_cell_list(Cell *c, CellList *l);
extern CellList *remove_cell_list(Cell *c, CellList *l);
extern void add_dependencies(Cell *c, Exp *e, BOOLEAN mode);
extern int propagate_from_cell(Cell *cell, INT16 flag);
extern int update_from_cell(Cell *c);
extern void update_all_cells();
extern void attach_all_cells(void);
extern void detach_all_cells(CellRef ref, int dir, CellRef change);
