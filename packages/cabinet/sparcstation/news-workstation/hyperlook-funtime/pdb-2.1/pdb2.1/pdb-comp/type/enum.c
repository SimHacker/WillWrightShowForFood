#include <util.h>
#include <texpr.h>
#include <enum.h>
#include <context.h>

/****************************************************************************
 * File:   type/enum.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Enumerated types are defined in current context as a sort of macro.
 * The parser will replace enumerated names by their value. The only real
 * difference with macros is:
 *	- they last as long as the current context
 *	- the default value is automatically incremented
 */

/* the current default value */
static int current = 0;

/****************************************************************************
 * Define a new set of enumerated values
 */

int define_enum(name *nm)
{
	register context *p;

	current = 1;

	if (!nm) return 0;

	for (p = ctx ; p ; p = p->next)
		if (find_nmhash(p->enum_index,nm)) {
			report(HERE,228,nm);
			return 0;
		}
	add_nmhash(ctx->enum_index,nm,(void *)1);
	return 1;
}

/****************************************************************************
 * Add a new value
 */

void add_enum_value(name *nm, expr *e)
{
	enum_value *ev;

	if (e && (e = expr_cast_implicit(&te_int,e))) {
		if (e->flags & t_number)
			current = (int)e->u_num;
		else
			report(HERE,203);
	}
	del_expr(e);

	if (find_nmhash(ctx->enum_value_index,nm)) {
		report(HERE,229,nm);
		current++;
		return;
	}

	ev = NEW(enum_value,1);
	ev->nm = nm;
	ev->value = current++;
	ev->next = ctx->enum_values;
	ctx->enum_values = ev;
	add_nmhash(ctx->enum_value_index,nm,ev);
}

/****************************************************************************
 * find a enumerated value
 */

enum_value *find_enum_value(name *nm)
{
	register enum_value *ev;
	register context *p;

	for (p = ctx ; p ; p = p->next)
		if ((ev = find_nmhash(p->enum_value_index,nm)) != 0)
			return ev;

	return 0;
}

/****************************************************************************
 * Check if a name is an enumerated value name (used by the input scanner)
 */

int is_enum_name(name *nm)
{
	return find_enum_value(nm) != 0;
}

/****************************************************************************
 * Destroy a list of enumerated values
 */

void destroy_enums(enum_value *v)
{
	enum_value *p;

	while ((p = v) != 0) {
		v = p->next;
		DELETE(p);
	}
}

#ifdef DEBUG
/****************************************************************************
 * list all enumerated values
 */

void list_enum_values(FILE *fp, enum_value *v)
{
	if (v) {
		fprintf(fp,"enum {\n");
		for (; v ; v = v->next)
			fprintf(fp,"\t%s = %d,\n",v->nm,v->value);
		fprintf(fp,"};\n");
	}
}
#endif
