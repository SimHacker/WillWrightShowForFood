#include <util.h>
#include <stat.h>

/****************************************************************************
 * File:   stat/return.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * This program removes some conditional return statements.
 * This is done using code duplication. Code duplication can 
 * be VERY costly. It must be applied only if the resulting
 * code is smaller than the orginal.
 *
 * An example of a conditional statement is:
 *
 *	if (..) {
 *		if (..)
 *			return;
 *	}
 *	stat... 	<-- conditional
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
 * Another example is:
 *
 *	{
 *		if (..)
 *			exit
 *		else
 *			return
 *		
 *		if (..)
 *			exit
 *		...
 *	} loop
 *	stat... <-- conditional
 *
 * This code is transformed by replacing all the exit statements inside
 * the loop by the conditional statement.
 *
 *	{
 *		if (..)
 *			stat...
 *		else
 *			return;
 *		
 *		if (..)
 *			stat...
 *		...
 *	} loop
 *
 */

/***************************************************************
 * Count the number of exit points from a loop.
 * The scope of an exit statement is limited by loops.
 */

static int count_exits(stat *s)
{
	int n = 0;
	branch *b;

	if (stat_exits(s))
		for (s = s->u_stat.first ; s ; s = s->next) 
			switch (s->flags) {
			case s_if:
				n += count_exits(s->u_if.t);
				n += count_exits(s->u_if.f);
				break;
			case s_switch:
				for (b = s->u_switch.first ; b ; b = b->next)
					n += count_exits(b->s);
				break;
			case s_exit:
				n++;
				break;
			}
	return n;
}

/***************************************************************
 * Replace the exit statements in 's' by copies of 'e'.
 * The old exit statements are replaced by empty expression
 * statements for simplicitity (these are no-ops).
 */

static void replace_exits(stat *s, stat *e)
{
	branch *b;
	stat *p;

	/* replace each exit from this loop by 'e' */

	if (!stat_exits(s))  return;

	s->contains &= ~s_exit;
	s->dead = 0;
	for (p = s->u_stat.first ; p ; p = p->next) {
		switch (p->flags) {
		case s_if:
			replace_exits(p->u_if.t,e);
			replace_exits(p->u_if.f,e);
			p->contains = p->u_if.t->contains | p->u_if.f->contains;
			p->dead = p->u_if.t->dead && p->u_if.f->dead;
			break;
		case s_switch:
			p->dead = 1;
			p->contains = 0;
			for (b = p->u_switch.first ; b ; b = b->next) {
				replace_exits(b->s,e);
				p->contains |= b->s->contains;
				if (stat_dead(b->s)) p->dead = 0;
			}
			if (p->u_switch.def) p->dead = 0;
			break;
		case s_exit:
			p->flags = p->contains = s_expr;
			p->dead = 0;
			p->u_expr.e = 0;
			stat_cat(s,stat_copy(e));
			return;
		}
		s->contains |= p->contains;
		if (p->dead) s->dead = 1;
	}
}

/***************************************************************
 * Count the number of break statements from a switch.
 * The scope of an break statement is limited by a switch or a loop.
 */

static int count_breaks(stat *s)
{
	int n = 0;

	if (stat_breaks(s))
		for (s = s->u_stat.first ; s ; s = s->next) 
			switch (s->flags) {
			case s_if:
				n += count_breaks(s->u_if.t);
				n += count_breaks(s->u_if.f);
				break;
			case s_break:
				n++;
				break;
			}
	return n;
}

/***************************************************************
 * Replace the break statements in 's' by copies of 'e'.
 * The old break statements are replaced by empty expression
 * statements for simplicitity (these are no-ops).
 */

static void replace_breaks(stat *s, stat *e, branch *br)
{
	branch *b;
	stat *p;

	/* replace each break from this loop by 'e' */

	if (!stat_breaks(s))  return;

	s->contains &= ~s_break;
	s->dead = 0;
	for (p = s->u_stat.first ; p ; p = p->next) {
		switch (p->flags) {
		case s_if:
			replace_breaks(p->u_if.t,e,br);
			replace_breaks(p->u_if.f,e,br);
			p->contains = p->u_if.t->contains | p->u_if.f->contains;
			p->dead = p->u_if.t->dead && p->u_if.f->dead;
			break;
		case s_cont:
			b = find_branch(br,p->u_cont.e);
			p->contains = s_cont | b->s->contains;
			p->dead = b->s->dead;
			break;
		case s_break:
			p->flags = p->contains = s_expr;
			p->dead = 0;
			p->u_expr.e = 0;
			stat_cat(s,stat_copy(e));
			return;
		}
		s->contains |= p->contains;
		if (p->dead) s->dead = 1;
	}
}

/***************************************************************
 * Remove conditional return statements where this is
 * cost effective.
 * The cost of NOT removing a conditional return statement is:
 * 	n*8 + 16 + 8 + 8 = n*8 + 40
 * n is the number of flags needed in the code (8 bytes each).
 * 16 + 8 + 8 is the cost of "{..} if".
 */

void remove_returns(stat *s)
{
	stat *p, *nxt;
	int n;
	branch *b;

	if (!(s && stat_returns(s)))
		return;

	for (p = s->u_stat.first ; p ; p = p->next) {
		if (stat_dead(p))
			return;
		if (!stat_returns(p))
			continue;

		switch (p->flags) {
		case s_if:
			if (p->next) {
				n = 0;
				if (!stat_dead(p->u_if.t)) n++;
				if (!stat_dead(p->u_if.f)) n++;
				if (((n-1) * stat_cost(p->next)) <= 
						((n*8) + 40)) {
					nxt = stat_stat(p->next);
					s->u_stat.last = p;
					p->next = 0;

					p->contains |= nxt->contains;
					p->u_if.t = stat_cat(p->u_if.t,
							stat_copy(nxt));
					p->u_if.f = stat_cat(p->u_if.f,nxt);
					p->dead = p->u_if.t->dead && 
							p->u_if.f->dead;
				}
			}
			remove_returns(p->u_if.t);
			remove_returns(p->u_if.f);
			break;
		case s_loop:
			if (p->next) {
				n = count_exits(p->u_loop.b);
				if (((n-1) * stat_cost(p->next)) <= 
						((n*8) + 40)) {
					nxt = stat_stat(p->next);
					s->u_stat.last = p;
					p->next = 0;

					replace_exits(p->u_loop.b,nxt);
					p->contains |= nxt->contains;
					p->dead = !stat_exits(p->u_loop.b);
					del_stat(nxt);
				}
			}
			break;
		case s_switch:
			if (p->next) {
				n = 0;
				for (b = p->u_switch.first ; b ; b = b->next)
					n += count_breaks(b->s);
				if (!p->u_switch.def) n++;

				if (((n-1) * stat_cost(p->next)) <= 
						((n*8) + 40)) {
					nxt = stat_stat(p->next);
					s->u_stat.last = p;
					p->next = 0;

					p->dead = 1;
					p->contains = s_switch;
					for (b = p->u_switch.last ; b ; 
							b = b->prev) {
						replace_breaks(b->s,nxt,
							p->u_switch.first);
						if (!b->s->dead)
							p->dead = 0;
						p->contains |= b->s->contains;
					}
					if (!p->u_switch.def) {
						b = NEW(branch,1);
						b->p = p->p;
						b->s = nxt;
						b->prev = p->u_switch.last;
						b->prev->next = b;
						p->u_switch.last = b;
						p->u_switch.def = b;
						if (!b->s->dead) p->dead = 0;
						p->contains |= b->s->contains;
					} else
						del_stat(nxt);
				}
			}
			for (b = p->u_switch.first ; b ; b = b->next)
				remove_returns(b->s);
			break;
		}
	}

}
