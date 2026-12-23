/****************************************************************************
 *	PostScript operator definitions
 *
 *	This file contains definitions for all the
 *	Adobe PostScript language operators and types.
 *	The graphics operators are in 'graphics.h'.
 * 
 * HISTORY
 * {2}	 9-May-92  Rafael Bracho (rxb) at home.
 * 	Added support for NeWS 3.0 and 3.0.1.
 * 
 * {1}	May 1991  Cathy Waite & Tim Niblett, Turing Institute
 *	Created.
 */

#ifdef _pdb_
#ifndef _postscript_operators_
#define _postscript_operators_
#include <stdpdb.h>

/*
 *	_OWNversion_ defines the version of OpenWindows against which
 *	we're trying to compile.  The value is formed by concatenating
 *	the version, dot-release, and dot-dot-release numbers.  Important
 *	values are 300 and 301 for OpenWindows V3 and V3.0.1 (Solaris 2.0
 *	version).  Although past values are 100, 101 and 200, any value
 *	under 300 is interpreted as OpenWindows V2.
 */
#ifndef	_OWNversion_
#define	_OWNversion_	300	    /* Default: OpenWindows V3 */
#endif

/* types */
typedef int             integertype;
typedef float           realtype;
typedef struct {} 	*dicttype;
typedef char            *stringtype;
typedef any             filetype;
typedef name            nametype;
typedef boolean         booleantype;
typedef any             *arraytype;
typedef any             *packedarraytype;
typedef any             savetype;
typedef any             marktype;
typedef any             nulltype;
typedef any             operatortype;

/* stack operators */
operator int            count();
operator int            counttomark();

protected(pop);
protected(dup);
protected(exch);
protected(roll);
protected(index);
protected(clear);
protected(mark);
protected(cleartomark);

/* arithmetic and math operators */
operator float          abs(float);
operator int            abs(int);
operator float          add(float,float);
operator int            add(int,int);
operator float          div(float,float);
operator int            idiv(int,int);
operator int            mod(float,float);
operator float          mul(float,float);
operator int            mul(int,int);
operator float          neg(float);
operator int            neg(int);
operator float          sub(float,float);
operator int            sub(int,int);
operator float          sqrt(float);
operator float          exp(float,float);
operator float          ceiling(float);
operator float          floor(float);
operator float          round(float);
operator float          truncate(float);
operator float          atan(float,float);
operator float          cos(float);
operator float          sin(float);
operator float          ln(float);
operator float          log(float);
operator float          rand();
operator void           srand(int);
operator int            rrand();

/* poly morphic operators */
operator dicttype       copy(dicttype,dicttype);
operator char           *copy(char *,char *);
operator any            *copy(any *,any *);
operator int            length(dicttype);
operator int            length(char *);
operator int            length(any *);
operator any            *getinterval(any *,int,int);
operator char           *getinterval(char *,int,int);
operator void           putinterval(char *,int,char *);
operator void           putinterval(any *,int,any *);

/* array operators */
/* also defined in stdpdb.h */
operator any            *array(int);
protected(packedarray);
protected(aload);
protected(astore);

/* dictionary operators */
operator dicttype 	dict(int);
operator void           begin(dicttype);
operator void           end();
operator void           def(any,any);
operator void           store(any,any);
operator boolean        known(dicttype,any);
operator any            load(any);
operator int            maxlength(dicttype);
operator dicttype 	systemdict();
operator dicttype       userdict();
#if (_OWNversion_ >= 300)
operator dicttype	shareddict();
#endif
operator dicttype       currentdict();
operator int            countdictstack();
operator dicttype       *dictstack(any *);

operator dicttype       where(any) = "where not {null} if";

/* string operators */
operator char           *string(int);
operator char           **anchorsearch(char *,char *) =
			"anchorsearch {2 array astore} {pop null} ifelse";
operator char           **search(char *,char *) =
			"search {3 array astore} {pop null} ifelse";

/* relational and bitwise operators */
operator boolean        eq(any,any);
operator boolean        ne(any,any);
operator boolean        ge(float,float);
operator boolean        ge(char *,char *);
operator boolean        gt(float,float);
operator boolean        gt(char *,char *);
operator boolean        le(float,float);
operator boolean        le(char *,char *);
operator boolean        lt(float,float);
operator boolean        lt(char *,char *);
operator boolean        not(boolean);
operator int            not(int);
operator boolean        and(boolean,boolean);
operator int            and(int,int);
operator boolean        or(boolean,boolean);
operator int            or(int,int);
operator boolean        xor(boolean,boolean);
operator int            xor(int,int);
operator int            bitshift(int,int);

/* control operators */
operator int            countexecstack();
operator any            *execstack(any *);
operator void		exec(any);
operator void		quit();
operator boolean	stopped(any);

protected(ifelse);
protected(repeat);
protected(loop);
protected(exit);

/* type conversion and property operators */
operator name           type(any);
operator int            cvi(char *);
operator int            cvi(float);
operator any            cvlit(any);
operator name           cvn(char *);
operator float          cvr(char *);
operator float          cvr(int);
operator char           *cvrs(int,int,char *);
operator char           *cvs(any,char *);
operator any            cvx(any);
operator any            *executeonly(any *);
operator char           *executeonly(char *);
operator any            *readonly(any *);
operator char           *readonly(char *);
operator dicttype       readonly(dicttype);
operator boolean        xcheck(any);
operator boolean        rcheck(any *);
operator boolean        rcheck(char *);
operator boolean        rcheck(dicttype);
operator boolean        wcheck(any *);
operator boolean        wcheck(char *);
operator boolean        wcheck(dicttype);

/* file operators */
operator filetype       file(char *,char *);
operator void           closefile(filetype);
operator int            bytesavailable(filetype);
operator void           write(filetype,int);
operator void           writehexstring(filetype,char *);
operator void           writestring(filetype,char *);
operator void           flush();
operator void           flushfile(filetype);
operator boolean        status(filetype);
operator void           run(filetype);
operator filetype       currentfile();
operator void           print(char *);
operator void           prompt();
operator void           echo(boolean);
operator int            read(filetype) = "read not {-1} if";
operator char           *readhexstring(filetype,char *) =
		"readhexstring not 1 index () eq and { pop null } if";
operator char           *readline(filetype,char *) =
		"readline not 1 index () eq and { pop null } if";
operator char           *readstring(filetype,char *) =
		"readstring not 1 index () eq and { pop null } if";
operator any            *token(filetype) =
                                "token {[exch]} {null} ifelse";

/* virtual memory operators */
typedef struct {
    int avail, used, size;
} VM;
operator savetype       save();
operator void           restore(savetype);
operator VM		vmstatus();

/* miscellaneous operators */
operator char           *version();
operator realtype       usertime();
operator void           stack();
operator void           pstack();

#endif
#endif
