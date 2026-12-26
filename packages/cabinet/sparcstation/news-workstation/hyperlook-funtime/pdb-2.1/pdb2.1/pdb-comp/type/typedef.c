#include <util.h>
#include <texpr.h>
#include <typedef.h>
#include <context.h>

/****************************************************************************
 * File:   type/typedef.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Typedefs are a way of associating a type to an identifier.
 * These associations are not resolved directly in order to allow
 * better type checking. For example:
 *
 *	typedef float number;
 *	typedef float num;
 *	number	n0;
 *	num	n1;
 *	n0 = n1;
 *
 * A type error occurs in the last expression because the typedefs are
 * not resolved.
 */

/****************************************************************************
 * find a typedef
 */

tdef *find_tdef(name *nm)
{
	register tdef *td;
	register context *p;

	for (p = ctx ; p ; p = p->next)
		if ((td = (tdef *)find_nmhash(p->tdef_index,nm)) != 0)
			return td;
	return 0;
}

/****************************************************************************
 * define a typedef in the current context.
 */

tdef *define_tdef(ident id)
{
	tdef *td;

	if (id.type->real->flags & t_func) {
		report(id.p,193,id.nm);
		return 0;
	}

	if ((td = find_tdef(id.nm)) != 0) {
		report(id.p,236,id.nm);
		report(td->id.p,225,id.nm);
		return 0;
	}

	td = NEW(tdef,1);
	td->id = id;
	td->id.type = texpr_tdef(id.nm,id.type);
	td->next = ctx->tdefs;
	ctx->tdefs = td;
	add_nmhash(ctx->tdef_index,id.nm,td);
	return td;
}

/****************************************************************************
 * check if a name is a type name (used by the input scanner)
 */

int is_type_name(name *nm)
{
	return find_tdef(nm) != 0;
}

/****************************************************************************
 * destroy a list of typedefs
 */

void destroy_tdefs(tdef *t)
{
	tdef *p;

	while ((p = t) != 0) {
		t = p->next;
		DELETE(p);
	}
}

#ifdef DEBUG
/****************************************************************************
 * print a list of all type names 
 */

void list_tdefs(FILE *fp, tdef *td)
{
	if (td) {
		list_tdefs(fp,td->next);
		fprintf(fp,"typedef %s;\t",texpr_str(td->id.result,td->id.nm));
		fprintf(fp,"/* %s */\n",texpr_str(td->id.result->real,0));
	}
}
#endif
