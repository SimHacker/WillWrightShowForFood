#include <util.h>
#include <stat.h>

/****************************************************************************
 * File:   stat/flow.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Compute data flow for statements.
 */

static frame stat_flow_stat(stat *s, frame current, frame loop, branch *br)
{
	branch *b;
	frame f;

	if (!s)
		return current;

	current = stat_flow_stat(s->next,current,loop,br);

	switch (s->flags) {
	case s_stat:
		current = stat_flow_stat(s->u_stat.first,current,loop,br);
		break;
	case s_if:
		f = or(stat_flow_stat(s->u_if.t,current,loop,br),
			stat_flow_stat(s->u_if.f,current,loop,br));
		current = expr_flow(s->u_if.c,f);
		break;
	case s_loop:
		if (!stat_for_loop(s,current)) {
			f = stat_flow_stat(s->u_loop.b,empty,current,br);
			current = stat_flow_stat(s->u_loop.b,f,current,br);
			break;
		}
	case s_for:
		f = stat_flow_stat(s->u_for.b,current,current,br);
		f = frame_sub(s->u_for.id,f);
		f = or(f,current);
		f = stat_flow_stat(s->u_for.b,f,f,br);
		f = frame_sub(s->u_for.id,f);
		f = or(f,current);
		f = expr_flow(s->u_for.limit,f);
		current = frame_add(s->u_for.id,f);
		break;
	case s_exit:
		current = loop;
		break;
	case s_return:
		current = expr_flow(s->u_return.e,empty);
		break;
	case s_expr:
		current = expr_flow(s->u_expr.e,current);
		break;
	case s_forall:
		f = stat_flow_stat(s->u_forall.b,current,current,br);
		if (s->u_forall.key) f = frame_sub(s->u_forall.key,f);
		if (s->u_forall.val) f = frame_sub(s->u_forall.val,f);
		f = or(f,current);
		f = stat_flow_stat(s->u_forall.b,f,f,br);
		if (s->u_forall.key) f = frame_sub(s->u_forall.key,f);
		if (s->u_forall.val) f = frame_sub(s->u_forall.val,f);
		f = or(f,current);
		current = expr_flow(s->u_forall.e,f);
		break;
	case s_cont:
		current = find_branch(br,s->u_cont.e)->s->input;
		break;
	case s_break:
		break;
	case s_switch:
		f = empty;

		for (b = s->u_switch.last ; b ; b = b->prev)
			f = or(f,stat_flow_stat(b->s,current,loop,
				s->u_switch.first));

		if (!s->u_switch.def)
			f = or(f,current);

		for (b = s->u_switch.last ; b ; b = b->prev) {
			stat_flow_stat(b->s,current,loop,
				s->u_switch.first);
			b->s->input = f;
		}

		current = expr_flow(s->u_switch.e,f);
		break;
	default:
		report(HERE,298);
	}

	return s->input = current;
}

frame stat_flow(stat *s)
{
	return stat_flow_stat(s,empty,empty,0);
}
