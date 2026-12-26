#include <util.h>
#include <context.h>
#include <enum.h>
#include <ident.h>
#include <struct.h>
#include <typedef.h>
#include <class.h>

/****************************************************************************
 * File:   func/context.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Context management.
 * The context stack is a push down list. An new context is
 * pushed on the stack inside every function/class.
 */

context *ctx = 0;
context *top_ctx = 0;

/*********************************************************************
 * C only knows 2 contexts: local and global. In PdB (because of
 * the classing) more contexts are required.
 */

void push_context(context *c)
{
	if (!ctx) top_ctx = c;
	c->next = ctx;
	ctx = c;
}

context *pop_context()
{
	context *c = ctx;
	ctx = c->next;
	if (!ctx) top_ctx = 0;
	return c;
}

/*********************************************************************
 * Allocate/Deallocate contexts
 */

context *new_context(context_mode m)
{
	context *c = NEW(context,1);
	c->mode = m;
	return c;
}

void clean_context(context *c)
{
	destroy_structs(c->structs);
	del_nmhash(c->struct_index);
	destroy_enums(c->enum_values);
	del_nmhash(c->enum_index);
	del_nmhash(c->enum_value_index);
	destroy_tdefs(c->tdefs);
	del_nmhash(c->tdef_index);
	destroy_idents(c->idents);
	del_nmhash(c->ident_index);
	destroy_classes(c->classes);
	del_nmhash(c->class_index);
	zerobytes(c,sizeof(context));
}

void delete_context(context *c)
{
	clean_context(c);
	DELETE(c);
}

/*********************************************************************
 * List the context stack. (debugging)
 */

#ifdef DEBUG
void list_context(FILE *fp, int local)
{
	context *p, *q = local ? top_ctx : 0;

	for (p = ctx ; p != q ; p = p->next) {
		fprintf(fp,"/* CONTEXT d */\n");
		list_enum_values(fp,p->enum_values);
		list_tdefs(fp,p->tdefs);
		list_structs(fp,p->structs);
		list_idents(fp,p->idents);
		list_classes(fp,p->classes);
	}
}
#endif
