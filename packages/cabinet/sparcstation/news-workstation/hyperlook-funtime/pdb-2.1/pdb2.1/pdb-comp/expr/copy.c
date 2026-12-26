#include <util.h>
#include <expr.h>

/****************************************************************************
 * File:   expr/copy.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Create a copy of an expression.
 */

expr *expr_copy(expr *e)
{
	int i;
	expr *n;

	if (!e) return 0;

	n = NEW(expr,1);
	*n = *e;

	switch (e->flags) {
	case e_op:
		op1(n) = expr_copy(op1(e));
		op2(n) = expr_copy(op2(e));
		op3(n) = expr_copy(op3(e));
		break;
	case e_func:
		n->u_func.e = expr_copy(e->u_func.e);
		n->u_func.argv = NEW(expr *,e->u_func.argc);
		for (i = 0 ; i < e->u_func.argc ; i++)
			n->u_func.argv[i] = expr_copy(e->u_func.argv[i]);
		break;
	case e_array:
		n->u_array.argv = NEW(expr *,e->u_array.argc);
		for (i = 0 ; i < e->u_array.argc ; i++)
			n->u_array.argv[i] = expr_copy(e->u_array.argv[i]);
		break;
	case e_cast:
		n->u_cast.e = expr_copy(e->u_cast.e);
		break;
	}
	return n;
}
