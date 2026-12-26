#ifndef _util_
#define _util_

/****************************************************************************
 * File:   util/util.h
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * General purpose utillities.
 */

#include <stdio.h>
#include <string.h>

#ifndef gnu
#include <stdlib.h>
#endif

#include "qlalloc.h"
#include "name.h"
#include "error.h"
#include "rsrc.h"

#ifdef gnu
extern int atoi(char *);
extern void exit();
extern double atof(char *);
extern free(void *);
extern int fputc(char c, FILE *);
extern int fflush(FILE *);
extern int fclose(FILE *);
extern char *getenv(char *);
extern int fwrite(char *,int,int,FILE *);
extern int fprintf(FILE *,char *,...);
extern int printf(char *,...);
extern char *malloc(int);
extern void abort();
extern int bzero(char *,int);
extern int strcasecmp(char *, char *);
#endif

extern int bcopy(char *,char *,int);
extern int bcmp(char *,char *,int);
extern int bzero(char *,int);

#define ALLOC(n)	qlalloc(n)
#define NEW(tp,nr)	((tp *)qlalloc((nr)*sizeof(tp)))
#define DELETE(ptr)	qlfree(ptr)

#ifndef abs
#define abs(a)		(((a) < 0) ? -(a) : (a))
#endif

#define min(a,b)	(((a) < (b)) ? (a) : (b))
#define max(a,b)	(((a) > (b)) ? (a) : (b))

#define copybytes(to,from,n)	bcopy((char *)(from),(char *)(to),n)
#define zerobytes(from,n)	bzero((char *)(from),n)
#define cmpbytes(from,to,n)	bcmp((char *)(from),(char *)(to),n)

/* _util_ */
#endif
