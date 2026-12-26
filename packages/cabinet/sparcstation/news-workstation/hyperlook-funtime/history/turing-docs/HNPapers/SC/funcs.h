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
	Value (*eval_fun)();
} Findex;


extern void fregister(char *, Value (*)(Value *), int, int, Vtype, int, 
		      void (*)(), Value (*)()) ;
extern void init_funs(void);
extern Findex *flookup(char *);
extern Findex *ffind(INT16);
extern Fun *new_funref(void);
