#include <util.h>
#include <stat.h>

/****************************************************************************
 * File:   stat/cost.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Estimate the cost of the code. The cost is expressed in
 * bytes of PostScript code. If no good estimate can be given
 * a high value should be returned. Used for loop generation
 * see stat/loop.c.
 */

int stat_cost(stat *s)
{
	int c = 0;
	if (!s) return 0;

	switch (s->flags) {
	case s_stat:
		for (s = s->u_stat.first ; s ; s = s->next)
			c += stat_cost(s);
		break;
	case s_expr:
		c += expr_cost(s->u_expr.e);
		break;
	case s_return:
		c += expr_cost(s->u_return.e);
		break;
	case s_if:
		c += expr_cost(s->u_if.c);
		c += stat_cost(s->u_if.t);
		c += stat_cost(s->u_if.f);
		break;
	case s_exit:
		c += 8;
		break;
	default:
		c += 100;
		break;
	}
	return c;
}
