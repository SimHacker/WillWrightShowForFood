#ifndef _struct_
#define _struct_

/****************************************************************************
 * File:   incl/struct.h
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Data structure for structures.
 */

#include <texpr.h>
#include <ident.h>

#define MAXFIELDS		16

typedef struct structure structure;

struct structure {
	ident		id;		/* struct identifier */
	int		nr;		/* number of fields */
	ident		*field;		/* fields */
	structure	*next;
};

extern ident *find_field(structure *s, name *nm);
extern int find_field_offset(structure *s, name *nm);
extern void destroy_structs(structure *p);
extern structure *find_struct(name *nm);
extern ident define_struct(ident id, int nr, ident *field);

#ifdef DEBUG
extern void list_structs(FILE *, struct structure *);
#endif

#endif
