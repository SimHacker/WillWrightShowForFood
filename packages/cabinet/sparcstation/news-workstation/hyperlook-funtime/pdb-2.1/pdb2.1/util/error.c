#include <util.h>
#include <stdarg.h>

/****************************************************************************
 * File:   util/eror.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Error reporting. Makes use of the resource manager.
 */

#ifdef gnu
extern char *vfprintf(FILE *, char *, va_list);
#endif

char *inputfile;
int inputln;
char *inputfunc;
char *inputfuncfile;

int verbose = 0;
int debug = 0;
int maxerrors = 20;
int nrerrors = 0;
int nrwarnings = 0;
static char *currentfunc = (char *)-1;

static name *warn_prefix = 0;
static name *err_prefix = 0;
static name *fatal_prefix = 0;

static void pwhere(pos p)
{
	if (inputfunc != currentfunc) {
		currentfunc = inputfunc;
		if (currentfunc)
			fprintf(stderr,rsrc(6),inputfuncfile,inputfunc);
		else
			fprintf(stderr,rsrc(5),inputfile);
		fprintf(stderr,"\n");
	}
	fprintf(stderr,rsrc(7),p.file,p.ln);
}

pos here()
{
	pos p;
	p.file = inputfile;
	p.ln = inputln;
	return p;
}

/************************************************************************
 * report errors and warnings
 */

int report(pos p, int nr,...)
{
	char *err;
	va_list		args;

	if (!fatal_prefix)
		fatal_prefix = rsrc(1);
	if (!err_prefix)
		err_prefix = rsrc(2);
	if (!warn_prefix)
		warn_prefix = rsrc(3);

	if (nrerrors > maxerrors)
		return 0;
	err = rsrc(nr);
	if (strncmp(err,warn_prefix,namelen(warn_prefix))) {
		if (nrerrors++ == maxerrors) 
			err = rsrc(1);
	} else
		nrwarnings++;

	pwhere(p);
	va_start(args,nr);
	if (strncmp(err,err_prefix,namelen(err_prefix)))
		vfprintf(stderr,err,args);
	else
		vfprintf(stderr,err + namelen(err_prefix),args);
	fprintf(stderr,"\n");
	if (!strncmp(err,fatal_prefix,namelen(fatal_prefix)))
		exit(1);
	return 1;
}
