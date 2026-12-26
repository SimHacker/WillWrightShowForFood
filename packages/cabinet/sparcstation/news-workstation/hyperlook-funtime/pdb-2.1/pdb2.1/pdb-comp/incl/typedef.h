#ifndef _typedef_
#define _typedef_

/****************************************************************************
 * File:   incl/typedef.h
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Type defintions
 */

#include <texpr.h>
#include <ident.h>

typedef struct tdef tdef;

struct tdef {
	ident		id;		/* the identifier */
	tdef		*next;
};

extern tdef *find_tdef(name *nm);
extern tdef *define_tdef(ident id);
extern int is_type_name(name *nm);
extern void destroy_tdefs(tdef *t);

#ifdef DEBUG
extern void list_tdefs(FILE *, struct tdef *);
#endif

#endif

