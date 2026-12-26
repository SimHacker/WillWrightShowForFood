#ifndef _func_
#define _func_

/****************************************************************************
 * File:   incl/func.h
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Top level declarations
 */

#include <ident.h>
struct expr;
struct stat;
struct class;

extern void begin_output();
extern void end_output(int prepend);
extern void oprintf(char *fmt,...);

void extern_section(name *nm);

extern void begin_program();
extern void end_program();

extern void begin_func(ident id, int argc, struct ident *argv);
extern void end_func(struct stat *s);

extern void begin_method(ident c, ident id, int argc, struct ident *argv);
extern void end_method(struct stat *s);

extern void begin_class(int mode, pos p, name *nm, int nr, name **supers);
extern void end_class();

extern char *outptr, *outbuf;
extern FILE *outfp;
extern int dbcode;
extern int rmreturn;
extern int cpsmode;

#endif
