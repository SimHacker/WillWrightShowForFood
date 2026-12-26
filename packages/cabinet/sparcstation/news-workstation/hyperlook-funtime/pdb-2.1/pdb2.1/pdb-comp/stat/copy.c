#include <util.h>
#include <stat.h>

/****************************************************************************
 * File:   stat/copy.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Create a copy of a statement. The switch statement needs
 * some special attention since it must have a unique number.
 */

extern int switch_nr;

stat *stat_copy0(stat *s, int sw)
{
	branch *b, **bb;
	stat *n, *p;

	if (!s) return 0;

	n = NEW(stat,1);
	*n = *s;

	switch (s->flags) {
	case s_stat:
		p = n->u_stat.first = stat_copy0(s->u_stat.first,sw);
		while (p && p->next) p = p->next;
		n->u_stat.last = p;
		break;
	case s_if:
		n->u_if.c = expr_copy(s->u_if.c);
		n->u_if.t = stat_copy0(s->u_if.t,sw);
		n->u_if.f = stat_copy0(s->u_if.f,sw);
		break;
	case s_expr:
		n->u_expr.e = expr_copy(s->u_expr.e);
		break;
	case s_return:
		n->u_return.e = expr_copy(s->u_return.e);
		break;
	case s_loop:
		n->u_loop.b = stat_copy0(s->u_loop.b,sw);
		break;
	case s_forall:
		n->u_forall.e = expr_copy(s->u_forall.e);
		n->u_forall.b = stat_copy0(s->u_forall.b,sw);
		break;
	case s_switch:
		n->u_switch.nr = switch_nr++;
		n->u_switch.e = expr_copy(s->u_switch.e);
		bb = &n->u_switch.first;
		for (b = s->u_switch.first ; b ; b = b->next, 
						bb = &(*bb)->next) {
			*bb = NEW(branch,1);
			**bb = *b;
			(*bb)->e = expr_copy(b->e);
			(*bb)->s = stat_copy0(b->s,n->u_switch.nr);
			if (b == s->u_switch.def)
				n->u_switch.def = *bb;
		}

		for (b = n->u_switch.first ; b && b->next ; b = b->next)
			b->next->prev = b;
		n->u_switch.last = b;
		break;
	case s_cont:
		n->u_cont.e = expr_copy(s->u_cont.e);
		break;
	case s_for:
		n->u_for.limit = expr_copy(s->u_for.limit);
		n->u_for.b = stat_copy0(s->u_for.b,sw);
		break;
	}

	n->next = stat_copy0(s->next,sw);
	return n;
}

stat *stat_copy(stat *s)
{
	return stat_copy0(s,0);
}
