#ifndef _error_
#define _error_

/****************************************************************************
 * File:   util/error.h
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 */

#define HERE	(here())

typedef struct pos pos;
struct pos {
	name	*file;
	int	ln;
};

extern char *inputfile;
extern int inputln;
extern char *inputfunc;
extern char *inputfuncfile;
extern int maxerrors;
extern int nrerrors;
extern int nrwarnings;

extern int report(pos,int nr,...);

extern pos here();

extern int verbose;
extern int debug;
#endif
