#include <util.h>
#include <stat.h>
/****************************************************************************
 * File:   stat/del.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Deallocate statements
 */

void del_stat(stat *s)
{
	stat *p;
	branch *b;

	if (!s) return;

	switch (s->flags) {
	case s_stat:
		while ((p = s->u_stat.first) != 0) {
			s->u_stat.first = p->next;
			del_stat(p);
		}
		break;
	case s_expr:
		del_expr(s->u_expr.e); 
		break;
	case s_return:
		del_expr(s->u_return.e); 
		break;
	case s_if:
		del_expr(s->u_if.c); 
		del_stat(s->u_if.t);
		del_stat(s->u_if.f);
		break;
	case s_loop:
		del_stat(s->u_loop.b);
		break;
	case s_switch:
		while ((b = s->u_switch.first) != 0) {
			s->u_switch.first = b->next;
			del_expr(b->e);
			del_stat(b->s);
		}
		break;
	case s_cont:
		del_expr(s->u_cont.e);
		break;
	case s_forall:
		del_expr(s->u_forall.e);
		del_stat(s->u_forall.b);
		break;
	case s_for:
		del_expr(s->u_for.limit);
		del_stat(s->u_for.b);
		break;
	}
	DELETE(s);
}
