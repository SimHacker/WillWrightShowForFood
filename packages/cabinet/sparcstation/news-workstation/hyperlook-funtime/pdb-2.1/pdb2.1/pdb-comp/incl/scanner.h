#ifndef _scanner_
#define _scanner_

/****************************************************************************
 * File:   incl/scanner.h
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Scanner declarations
 */

typedef struct {
	pos		p;
	union {
		int	intval;
		int	boolval;
		double	realval;
		name	*nameval;
		name	*strval;
	} u;
} scanner_token;

extern int inputln;
extern name *inputfile;

extern int scantoken();
extern name *scanname();
extern int scanpostscript();
extern int scancps();

#endif
