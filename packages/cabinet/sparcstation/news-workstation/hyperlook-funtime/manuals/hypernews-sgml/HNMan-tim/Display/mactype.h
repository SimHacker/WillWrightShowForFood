
/* "@(#)mactype.h 1.2 7/29/89 Tim Niblett (Turing Institute)" */




#ifdef MAC
#define ALLOC(size)		mlalloc((long)(size))
#define MAIN			_main
#endif

#ifdef SUN
#define ALLOC(size)		malloc((unsigned)(size))
#define MAIN			main
#endif
