/****************************************************************************
 * File:   stdpdb.h
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Standard PdB definitions.
 */

#ifdef _pdb_
#ifndef _stdpdb_
#define _stdpdb_

#ifdef _protected_
#define protected(x)
#else
#define protected(x)	enum {x}
#endif

/* this is the minimal set of operators required by the PdB compiler */
operator any *array(int);

/* define some standard C types */
#define unsigned
#define register
#define auto
typedef int short;
typedef int long;
typedef float double;

#endif
#else
#define protected(x)
#endif
