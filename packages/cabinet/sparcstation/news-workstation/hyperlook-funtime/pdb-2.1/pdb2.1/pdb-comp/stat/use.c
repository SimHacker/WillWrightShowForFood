#include <util.h>
#include <stat.h>

/****************************************************************************
 * File:   stat/use.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Check if stat uses or modifies id. Used for
 * loop detection. See also stat/loop.c
 */

id_usage stat_use(stat *s, identifier *id)
{
	int u;
	branch *b;

	if (!s) return 0;

	switch (s->flags) {
	case s_stat:
		for (u = 0, s = s->u_stat.first ; s ; s = s->next)
			u |= stat_use(s,id);
		return u;
	case s_if:
		return expr_use(s->u_if.c,id) |
		       stat_use(s->u_if.t,id) |
		       stat_use(s->u_if.f,id);
	case s_loop:
		return stat_use(s->u_loop.b,id);
	case s_forall:
		u = 0;
		if (s->u_forall.key == id) u |= id_assigned;
		if (s->u_forall.val == id) u |= id_assigned;
		return u | expr_use(s->u_forall.e,id) |
			stat_use(s->u_forall.b,id);
	case s_for:
		u = 0;
		if (s->u_for.id == id) u |= id_assigned;
		return u | expr_use(s->u_for.limit,id) |
			stat_use(s->u_for.b,id);
	case s_expr:
		return expr_use(s->u_expr.e,id);
	case s_return:
		return expr_use(s->u_return.e,id);
	case s_switch:
		u = expr_use(s->u_switch.e,id);
		for (b = s->u_switch.first ; b ; b = b->next)
			u |= stat_use(b->s,id);
		return u;
	default:
		return 0;
	}
}
