/* %Z%%M% %I% %G% Tim NIblett */

/*  File:     qlalloc.h
    Author:   Tim Niblett
    Purpose:  Unknown (or possibly, don't care)
*/ 

#ifdef _qfalloc_
#define _GFALLOC_

extern void *qfalloc(unsigned long bytes);
extern void qffree(void *ptr);
extern void qfstats(void);

#endif /* _qfalloc_ */
