#include <util.h>
#include <expr.h>

/****************************************************************************
 * File:   expr/cost.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Estimate the cost of the expression code. The cost is 
 * expressed in bytes of PostScript code. If no good estimate 
 * can be given a high value should be returned.
 * Each PS token will cost approx. 8 bytes plus the cost of 
 * the data itself. An array will cost approx 32 bytes plus
 * 8 bytes per element.
 */

int expr_cost(expr *e)
{
	int c, i;
	if (!e) return 0;

	switch (e->flags) {
	case e_op:
		c = 8;
		c += expr_cost(op1(e));
		c += expr_cost(op2(e));
		c += expr_cost(op3(e));
		break;
	case e_int:
	case e_float:
	case e_bool:
	case e_name:
	case e_null:
	case e_id:
		c = 8;
		break;
	case e_string:
		c = namelen(e->u_string) + 16;
		break;
	case e_array:
		c = 16;
		for (c = 0, i = 0 ; i < e->u_array.argc ; i++)
			c += expr_cost(e->u_array.argv[i]);
		break;
	case e_func:
		c = 8;
		for (c = 0, i = 0 ; i < e->u_func.argc ; i++)
			c += expr_cost(e->u_func.argv[i]);
		break;
	case e_cast:
		c = expr_cost(e->u_cast.e) + 8;
		break;
	default:
		c = 100;
	}

	return c;
}
