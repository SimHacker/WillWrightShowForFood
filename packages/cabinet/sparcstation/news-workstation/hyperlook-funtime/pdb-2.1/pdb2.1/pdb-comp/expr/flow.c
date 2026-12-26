#include <util.h>
#include <expr.h>
#include <ident.h>

/****************************************************************************
 * File:   expr/flow.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Compute the data flow for an expression.
 */

frame expr_flow(expr *e, frame f)
{
	int i;

	if (!e)	return f;

	switch (e->flags) {
	case e_id:
		if (e->u_id->storage == store_local)
			f = frame_add(e->u_id,f);
		break;
	case e_op:
		f = (*e->u_op.op->flow)(e,f);
		break;
	case e_func:
		f = expr_flow(e->u_func.e,f);
		for (i = e->u_func.argc ; i-- ;)
			f = expr_flow(e->u_func.argv[i],f);
		break;
	case e_array:
		for (i = e->u_array.argc ; i-- ;)
			f = expr_flow(e->u_array.argv[i],f);
		break;
	case e_cast:
		f = expr_flow(e->u_cast.e,f);
	}
	return e->input = f;
}
