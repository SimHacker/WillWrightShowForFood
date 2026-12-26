h51420
s 00000/00000/00015
d D 1.4 91/06/12 19:40:06 tim 4 3
c Graphical version w/ multiple sheets and vars
e
s 00005/00000/00010
d D 1.3 91/06/03 12:12:10 tim 3 2
c Graphical working version w/ references
e
s 00000/00000/00010
d D 1.2 91/05/14 23:30:24 tim 2 1
c First graphics version
e
s 00010/00000/00000
d D 1.1 91/05/12 12:13:02 tim 1 0
c date and time created 91/05/12 12:13:02 by tim
e
u
U
f e 0
t
T
I 1
/* %Z%%M% %I% %G% Tim NIblett */

/*  File:     qlalloc.h
    Author:   Tim Niblett
    Purpose:  Unknown (or possibly, don't care)
*/ 

I 3
#ifdef _qfalloc_
#define _GFALLOC_

E 3
extern void *qfalloc(unsigned long bytes);
extern void qffree(void *ptr);
extern void qfstats(void);
I 3

#endif /* _qfalloc_ */
E 3
E 1
