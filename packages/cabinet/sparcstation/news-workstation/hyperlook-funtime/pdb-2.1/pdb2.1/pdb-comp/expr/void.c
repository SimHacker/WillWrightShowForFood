#include <util.h>
#include <expr.h>

int value_computed = 0;

/****************************************************************************
 * File:   expr/void.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Cast an expression to void
 * This means that all non effective operations are removed from
 * the root of the expression tree.
 * note: The global variable value_computed is set to 1 if
 *       an effective expression was deleted.
 * 	 Also note that expr_to_void returns may return 0.
 */

expr *expr_to_void0(register expr *e)
{
	register expr *n, *m;
	register int i;

	/* cast an expression to void */

	switch (e->flags) {
	case e_op:
		return e->u_op.op->to_void ? ((*e->u_op.op->to_void)(e)) : e;
	case e_array:
		/* [a,b,c] = (a,(b,c)) */
		for (n = 0, i = 0 ; i < e->u_array.argc ; i++)
			if ((m = expr_to_void0(e->u_array.argv[i])) != 0)
				n = n ? expr_comma(n,m) : m;
		/* don't use del_expr_data */
		DELETE(e->u_array.argv);
		DELETE(e);
		return n;
	case e_func:
		return e;
	case e_cast:
		n = e->u_cast.e;
		DELETE(e);
		return expr_to_void0(n);
	case e_id:
		value_computed = 1;
	default:
		del_expr(e);
		return 0;
	}
}

expr *expr_to_void(expr *e)
{
	/* cast an expression to void (and initialize value computed) */
	value_computed = 0;
	return e ? expr_to_void0(e) : 0;
}
