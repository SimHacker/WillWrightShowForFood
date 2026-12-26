#ifndef _class_
#define _class_

/****************************************************************************
 * File:   type/class.h
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * A data structure for classes.
 */

#include <ident.h>
#include <context.h>
#include <struct.h>

typedef struct class class;

struct class {
	context		ctx;		/* class context */
	ident		id;		/* class identifier */
	identifier	*classvar;	/* classof variable */
	identifier	*selfvar;	/* self variable */
	identifier	*supervar;	/* super variable */
	int		nrsupers;	/* number of super classes */
	class		**super;	/* super classes */
	int		nrparents;	/* number of parents */
	structure 	*superstruct;	/* super struture */
	class		**parent;	/* parents */
	class		*next;		/* next class */
	class		*nextparent;	/* next parent */
};

extern class *find_class(name *nm);
extern identifier *find_member(class *c, name *nm);
extern identifier *find_class_member(class *c, name *nm);
extern texpr *find_super_class_type(class *c, name *nm);
extern class *find_static_class(class *c, name *nm);

extern class *class_new(pos p, name *nm, int nr, name **sup);

extern void del_class(class *c);
extern void destroy_classes(class *c);

extern name *nm_new;
extern name *nm_self;
extern name *nm_super;

#ifdef DEBUG
void list_classes(FILE *fp, class *c);
#endif

#endif
