#ifndef _ident_
#define _ident_

/****************************************************************************
 * File:   incl/ident.h
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Data structure to store identifiers.
 */

#include <texpr.h>

typedef enum {
	store_local,
	store_global,
	store_static,
	store_class
} storage_type;

typedef enum {
	decl_normal,
	decl_extern,
	decl_operator,
	decl_typedef,
	decl_static
} declaration_type;

struct expr;
struct stat;
typedef struct ident ident;
typedef struct identifier identifier;

struct ident {
	pos		p;		/* where it was defined */
	name		*nm;		/* identifier name */
	texpr		*type;		/* the type */
	texpr		*result;	/* result type */
	int		argc;		/* argument count */
	ident		*argv;		/* argument vector */
};

struct identifier {
	unsigned int	storage:6;	/* storage class */
	unsigned int	operator:1;	/* true if it is an operator */
	unsigned int	defined:1;	/* true if it is defined */
	unsigned int	used:1;		/* true if used */
	unsigned int	offset:8;	/* offset in stack frame */
	ident		id;		/* the identifier */
	name		*macro;		/* operators only */
	identifier	*next;		/* next identifier */
	identifier	*collision;	/* operator collision */
};

typedef enum {
	id_same,
	id_similar,
	id_different,
	id_argc_wrong,
	id_arg_wrong,
	id_result_wrong
} cmp_ident_result;

typedef enum {
	id_used		= 001,
	id_assigned	= 002
} id_usage;

extern cmp_ident_result cmp_ident(ident id1, ident id2);
extern void set_ident_args(ident *id, int argc, ident *argv);
extern identifier *find_ident(name *nm);

extern identifier *declare_operator(ident id, struct expr *val);
extern identifier *define_id(storage_type sc, ident id);
extern identifier *declare_id(storage_type sc, ident id);
extern struct stat *declare_ident(declaration_type t, ident id, 
					struct expr *val);
extern void destroy_idents(identifier *id);

#ifdef DEBUG
extern void list_idents(FILE *, struct identifier *);
#endif

#endif
