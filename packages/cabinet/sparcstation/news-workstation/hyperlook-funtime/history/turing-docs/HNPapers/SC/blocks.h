/* %Z%%M% %I% %G% Tim NIblett */

extern CellRef cellref(char *s);
extern void organise(INT16 *srow, INT16 *scol, INT16 *erow, INT16 *ecol);
extern BOOLEAN legal_ref(CellRef ref);
extern CellRef cellmake(INT16 row, INT16 col);
extern CellRef celldiff(CellRef a, CellRef b);
extern CellRef cellsum(CellRef a, CellRef b);
extern BOOLEAN cellsame(CellRef a, CellRef b);
extern Exp *rel(CellRef ref, Exp *e);
extern BOOLEAN cellcame(CellRef a, CellRef b);
extern CellRef cellrelative(CellRef source, CellRef where);
extern CellRef cellnum(CellRef source);
extern CellRef cellr(CellRef source);
