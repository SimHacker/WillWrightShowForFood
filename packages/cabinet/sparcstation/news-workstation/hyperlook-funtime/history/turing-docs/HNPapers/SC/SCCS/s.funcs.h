h12542
s 00000/00000/00028
d D 1.4 91/06/12 19:40:02 tim 4 3
c Graphical version w/ multiple sheets and vars
e
s 00000/00000/00028
d D 1.3 91/06/03 12:12:08 tim 3 2
c Graphical working version w/ references
e
s 00003/00001/00025
d D 1.2 91/05/14 23:30:21 tim 2 1
c First graphics version
e
s 00026/00000/00000
d D 1.1 91/05/12 12:13:00 tim 1 0
c date and time created 91/05/12 12:13:00 by tim
e
u
U
f e 0
t
T
I 1
/* %Z%%M% %I% %G% Tim NIblett */


#define PLAIN	0
#define ARR	1

#define BINFUN	1
#define NORFUN	0

typedef struct Findex {
	char *name;
	Value (*fun)(Value *);
	int binop;
	int nargs;
	Vtype ret;
	INT16 index;
	int arraytype;	/* Array argument and single return if set */
	void (*dep_fun)();
I 2
	Value (*eval_fun)();
E 2
} Findex;


D 2
extern void fregister(char *, Value (*)(Value *), int, int, Vtype, int, void (*)()) ;
E 2
I 2
extern void fregister(char *, Value (*)(Value *), int, int, Vtype, int, 
		      void (*)(), Value (*)()) ;
E 2
extern void init_funs(void);
extern Findex *flookup(char *);
extern Findex *ffind(INT16);
extern Fun *new_funref(void);
E 1
