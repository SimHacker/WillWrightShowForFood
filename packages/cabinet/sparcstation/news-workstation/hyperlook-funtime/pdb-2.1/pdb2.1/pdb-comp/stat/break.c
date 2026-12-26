#include <util.h>
#include <stat.h>

/****************************************************************************
 * File:   stat/break.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * This program removes all conditional break statements.
 * An example of a conditional break statement is (within a switch):
 *
 *	if (..) {
 *		if (..)
 *			break;
 *	}
 *	stat...
 *
 * this code is transformed (by code duplication, yuk) into:
 *
 *	if (..) {
 *		if (..)
 *			break;
 *		else
 *			stat...
 *	} else
 *		stat...
 *
 * This must be done since the code generation can't cope with
 * statements which have 3 continuation states: continue, break, return.
 * Removing the breaks elimintas the 'break' state. Note that
 * the break statements are not actually removed.
 * Break statements are only effective within branches of
 * switch statements. Their scope is limited by
 * forall, loop and switch statements. This means that only
 * if statements will be affected.
 */

void remove_breaks(stat *s)
{
	stat *p;
	branch *b;

	/* Enumerate the code and call 'rm_breaks' for every branch
	 * of each switch statement. Only if statements are affected.
	 */

	if (s && stat_breaks(s)) {
		for (p = s->u_stat.first ; p ; p = p->next) {
			switch (p->flags) {
			case s_if:
				if (p->next && stat_breaks(p)) {
					stat *n = stat_stat(p->next);
					s->u_stat.last = p;
					p->next = 0;

					p->contains |= n->contains;
					p->u_if.t = stat_cat(p->u_if.t,
						stat_copy(n));
					p->u_if.f = stat_cat(p->u_if.f,n);
					p->dead = p->u_if.t->dead &&
						p->u_if.f->dead;
				}
				remove_breaks(p->u_if.t);
				remove_breaks(p->u_if.f);
				break;
			case s_loop:
				remove_breaks(p->u_loop.b);
				break;
			case s_forall:
				remove_breaks(p->u_forall.b);
				break;
			case s_for:
				remove_breaks(p->u_for.b);
				break;
			case s_switch:
				for (b = p->u_switch.first ; b ; b = b->next)
					remove_breaks(b->s);
				break;
			case s_expr:
			case s_return:
			case s_break:
			case s_cont:
			case s_exit:
				break;
			default:
				report(HERE,297);
			}
		}
	}
}
