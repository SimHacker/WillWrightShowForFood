#include <util.h>
#include <expr.h>
#include <stat.h>

/****************************************************************************
 * File:   expr/depend.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Check if an expression contains identifiers which are assigned
 * to by a statement. Used in loop generation, see stat/loop.c.
 */

int expr_depend(expr *e, stat *s)
{
	int i;

	if (!e) return 0;

	switch (e->flags) {
	case e_id:
		return stat_use(s,e->u_id) & id_assigned;
	case e_array:
		for (i = 0 ; i < e->u_array.argc ; i++)
			if (expr_depend(e->u_array.argv[i],s))
				return 1;
		return 0;
	case e_func:
		if (expr_depend(e->u_func.e,s))
			return 1;
		for (i = 0 ; i < e->u_func.argc ; i++)
			if (expr_depend(e->u_func.argv[i],s))
				return 1;
		return 0;
	case e_cast:
		return expr_depend(e->u_cast.e,s);
	case e_op:
		if (e->u_op.op->side_effect && 
		    (op1(e)->flags == e_id) &&
		    stat_use(s,op1(e)->u_id))
			return 1;

		return expr_depend(op1(e),s) ||
		       expr_depend(op2(e),s) ||
		       expr_depend(op3(e),s);
	default:
		return 0;
	}
}
