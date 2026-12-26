#ifndef _context_
#define _context_
#include <expr.h>
#include <stat.h>
#include <ident.h>

/****************************************************************************
 * File:   incl/context.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Context data structure.
 */

struct tdef;
struct structure;
struct enum_value;
struct class;

typedef enum {
	ctx_global,
	ctx_local,
	ctx_method,
	ctx_class
} context_mode;

typedef struct context context;

struct context {
	context_mode		mode;
	struct class		*self;
	ident			func;
	declaration_type	decl;
	int			offset;
	int			classdef;

	struct structure	*structs;
	nmhash			*struct_index;

	nmhash			*enum_index;
	struct enum_value	*enum_values;
	nmhash			*enum_value_index;

	struct tdef		*tdefs;
	nmhash			*tdef_index;

	identifier		*idents;
	nmhash			*ident_index;

	struct class		*classes;
	nmhash			*class_index;
	context			*next;
};

extern context *ctx;
extern context *top_ctx;

extern void push_context(context *c);
extern context *pop_context();

extern context *new_context(context_mode m);
extern void delete_context(context *c);
extern void clean_context(context *c);

#ifdef DEBUG
extern void list_context(FILE *, int local);
#endif

#endif
