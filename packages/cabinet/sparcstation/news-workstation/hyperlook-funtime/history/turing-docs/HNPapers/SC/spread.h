/* %Z%%M% %I% %G% Tim NIblett */

#include "assert.h"
#include "quickfit.h"
#include "hash.h"

#define ALLOC(n)	(qfalloc((unsigned long)(n)))
#define FREE(ptr)	(qffree((ptr)))

/*	Assume 16 bit shorts
 */

typedef short INT16;
typedef double FLOAT;
typedef enum {
  FALSE = 0,
  TRUE
  } BOOLEAN;


/*	Interesting numbers and macros
 *
 */
#define MAXR 76
#define MAXC 50

#define MAXLINE 1024
extern char line[];

#define SHIFT_DOWN 0
#define SHIFT_LEFT 1

#define max(a,b)	((a) < (b) ? (b) : (a))
#define min(a,b)	((a) < (b) ? (a) : (b))

/*	A cell no. must be in the top 15 bits
 *	with an absolute/relative flag in the top bit
 */

#define SHORT_MAX ((INT16)0x7FFF)

#define MAXARGS 16

typedef enum {
  V_NULL   =  0,
  V_BOOL   = 01,
  V_NUM    = 02,
  V_STRING = 04,
  V_ANY    = 07,
  V_ERR	 = 010
  } Vtype;

typedef struct {
  union {
    FLOAT n; /* 1st for initialisation */
    int b;
    char *s;
  } v;
  Vtype type;
} Value;

#define VTYPE(v)	((v).type)
#define VALUE(vv)	((vv).v)

/*	Casting values 
 *		It is important that values can be cast from one sort to
 *		another.  Here are the macros that do it
 #define V_TO_NUM(v)	(VYPE(v) == V_NUM ? VALUE(v).n : \

 (VTYPE(v) == V_BOOL ? (FLOAT)VALUE(v).b : 0.0))
 #define V_TO_BOOL(v)	(VTYPE(v) == V_BOOL ? VALUE(v).b : 0)
 #define V_TO_STRING(v)	(VTYPE(v) == V_STRING ? VALUE(v).s : v_to_s(v))
 */

#define C_INVALID       (INT16)(0x2)
#define C_CHANGED	(INT16)(0x4)
#define C_UPDATE	(INT16)(0x8)

#define E_DELETE 1
#define E_SHIFT  2
#define E_ALL    4

typedef struct CellRef {
  INT16 row, col;
  char arow, acol;
} CellRef;

typedef struct Fun {
  INT16 fun;
  int argc;
  struct Exp **argv;
} Fun;

struct CellList;
struct Table;

typedef struct Var {
  char *name;
  struct Table *t;
  CellRef ref;
  struct CellList *depend;
} Var;

typedef enum {
  CONST, VAR, FUN, CELL
  } e_type;

typedef struct Exp {
  union {
    Value v;		
    Fun *f;
    struct {
      struct Var *var;
      CellRef off;
    }c;
    struct CellRef r;
  } u;
  INT16 refcnt;
  e_type type;
} Exp;

struct CellList;
struct Table;

typedef struct Cell {
  Value	v;			/* The cached value */
  char	*format;		/* Uninterpreted format */
  Exp *exp;			/* The formula */
  struct CellList *depend;	/* List of dependent expressions */
  struct Table *t;
  CellRef where;
  INT16	flags;		/* Working variables */
} Cell;

typedef struct  Table {
  char *name;
  INT16 nrows, ncols;
  INT16 maxr, maxc;
  Cell ***tbl;
  hash_entry **names;
  short rowformats[MAXR];
  short colformats[MAXC];
  INT16 tempflag;
} Table;

typedef struct CellList {
  Cell *c;
  struct CellList *next;
} CellList;

extern Cell ***tbl;
extern Table *main_table;
extern hash_entry **tables;
extern int parse_error;

/* Here for later refinement of flexarrays 
 * although they are best done in C++ */

#define TABLE(sheet,ref)	(sheet)->tbl[(ref).row][(ref).col]
#define THECELL(ref) (main_table->tbl[(ref).row][(ref).col])
#define TOUCHCELL(ref) new_cell(main_table, (ref))
