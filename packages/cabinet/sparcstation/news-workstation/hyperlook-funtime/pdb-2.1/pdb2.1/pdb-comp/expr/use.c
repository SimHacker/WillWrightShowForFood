#include <util.h>
#include <expr.h>

/****************************************************************************
 * File:   expr/use.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Check the useage of an identifier. Used for loop generation.
 * See also stat/loop.c
 */

id_usage expr_use(expr *e, identifier *id)
{
	int i, u;

	if (!e) return 0;

	switch (e->flags) {
	case e_id:
		return (e->u_id == id) ? id_used : 0;
	case e_array:
		for (u = 0, i = 0 ; i < e->u_array.argc ; i++)
			u |= expr_use(e->u_array.argv[i],id);
		return u;
	case e_func:
		u = expr_use(e->u_func.e,id);
		for (i = 0 ; i < e->u_func.argc ; i++)
			u |= expr_use(e->u_func.argv[i],id);
		return u;
	case e_cast:
		return expr_use(e->u_cast.e,id);
	case e_op:
		if (e->u_op.op->side_effect && 
		    (op1(e)->flags == e_id) &&
		    (op1(e)->u_id == id))
			return id_assigned;

		return expr_use(op1(e),id) | 
		       expr_use(op2(e),id) |
		       expr_use(op3(e),id);
	default:
		return 0;
	}
}
