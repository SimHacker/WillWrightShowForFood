h17800
s 00001/00001/00161
d D 1.4 91/06/12 19:40:07 tim 4 3
c Graphical version w/ multiple sheets and vars
e
s 00043/00030/00119
d D 1.3 91/06/03 12:12:11 tim 3 2
c Graphical working version w/ references
e
s 00008/00012/00141
d D 1.2 91/05/14 23:30:25 tim 2 1
c First graphics version
e
s 00153/00000/00000
d D 1.1 91/05/12 12:13:03 tim 1 0
c date and time created 91/05/12 12:13:03 by tim
e
u
U
f e 0
t
T
I 1
/* %Z%%M% %I% %G% Tim NIblett */

#include "assert.h"
#include "quickfit.h"
I 3
#include "hash.h"
E 3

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


I 3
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

E 3
/*	A cell no. must be in the top 15 bits
 *	with an absolute/relative flag in the top bit
 */

D 3
#define ABS(c)	((c) & 0x4000)
#define NUM(c)	((c) & 0xBFFF)
#define SHORT_MAX ((INT16)0x3FFF)
E 3
I 3
#define SHORT_MAX ((INT16)0x7FFF)
E 3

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
I 2

E 2
 (VTYPE(v) == V_BOOL ? (FLOAT)VALUE(v).b : 0.0))
 #define V_TO_BOOL(v)	(VTYPE(v) == V_BOOL ? VALUE(v).b : 0)
 #define V_TO_STRING(v)	(VTYPE(v) == V_STRING ? VALUE(v).s : v_to_s(v))
 */

D 2
/* E_CURRENT:	expression under evaluation --- loop check	*/
/* E_INVALID:	expression needs re-evaluation			*/
/* E_ERR:	expression in error for some reason		*/
/* E_CONST:	expression is constant, no variable references	*/
/* C_CHANGED:	The cell has changed since flag reset		*/

E 2
#define C_INVALID       (INT16)(0x2)
#define C_CHANGED	(INT16)(0x4)
D 2
#define C_TEMP		(INT16)(0x8)
E 2
I 2
#define C_UPDATE	(INT16)(0x8)
I 3
D 4
#define C_CHAINING      (INT16)(0x10)
E 4
I 4
#define C_INSERT        (INT16)(0x10)
E 4
E 3
E 2

I 2
#define E_DELETE 1
#define E_SHIFT  2
I 3
#define E_ALL    4
E 3

E 2
typedef struct CellRef {
  INT16 row, col;
I 3
  char arow, acol;
E 3
} CellRef;

typedef struct Fun {
  INT16 fun;
I 2
  int argc;
E 2
  struct Exp **argv;
} Fun;

D 3
struct Var;
E 3
I 3
struct CellList;
struct Table;
E 3

I 3
typedef struct Var {
  char *name;
  struct Table *t;
  CellRef ref;
  struct CellList *depend;
} Var;

E 3
typedef enum {
  CONST, VAR, FUN, CELL
  } e_type;

typedef struct Exp {
  union {
    Value v;		
    Fun *f;
D 3
    struct Var *c;
E 3
I 3
    struct {
      struct Var *var;
      CellRef off;
    }c;
E 3
    struct CellRef r;
  } u;
  INT16 refcnt;
  e_type type;
} Exp;

D 3
typedef struct Var {
  char *name, *file;
} Var;

E 3
struct CellList;
struct Table;

typedef struct Cell {
D 3
  Value	v;		/* The cached value */
  void	*format;	/* Uninterpreted format */
  Exp *exp;	        /* The formula */
  struct CellList *depend;/* List of dependent expressions */
  Var *id;
E 3
I 3
  Value	v;			/* The cached value */
  char	*format;		/* Uninterpreted format */
  Exp *exp;			/* The formula */
  struct CellList *depend;	/* List of dependent expressions */
E 3
  struct Table *t;
  CellRef where;
  INT16	flags;		/* Working variables */
} Cell;

typedef struct  Table {
I 3
  char *name;
E 3
  INT16 nrows, ncols;
  INT16 maxr, maxc;
  Cell ***tbl;
D 3
  void *format;
E 3
I 3
  hash_entry **names;
  short rowformats[MAXR];
  short colformats[MAXC];
E 3
  INT16 tempflag;
} Table;

typedef struct CellList {
  Cell *c;
  struct CellList *next;
} CellList;

D 3
/*	Interesting numbers and macros
 *
 */
D 2
#define MAXR 50
#define MAXC 20

#define BLOCK_MODE 0
#define COPY_MODE  1
E 2
I 2
#define MAXR 76
#define MAXC 50
E 2

#define MAXLINE 1024
extern char line[];

#define SHIFT_DOWN 0
#define SHIFT_LEFT 1

#define max(a,b)	((a) < (b) ? (b) : (a))
#define min(a,b)	((a) < (b) ? (a) : (b))

E 3
extern Cell ***tbl;
extern Table *main_table;
I 3
extern hash_entry **tables;
E 3
extern int parse_error;

/* Here for later refinement of flexarrays 
 * although they are best done in C++ */

#define TABLE(sheet,ref)	(sheet)->tbl[(ref).row][(ref).col]
#define THECELL(ref) (main_table->tbl[(ref).row][(ref).col])
I 3
#define TOUCHCELL(ref) new_cell(main_table, (ref))
E 3
E 1
