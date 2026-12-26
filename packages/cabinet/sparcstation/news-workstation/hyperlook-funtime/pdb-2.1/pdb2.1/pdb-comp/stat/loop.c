#include <util.h>
#include <stat.h>

/****************************************************************************
 * File:   stat/loop.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * This program attempts to discover (reverse engineer) loops
 * which can be replaces by PostScript for loops. ps-repeat loops
 * are generate from ps-for loops during code generation.
 * Likely loops have the form:
 *
 * ...
 * {
 *	if (COND)
 *		exit
 *	else {
 *		...
 *		STEP
 *	}
 * } loop
 *
 * upto loop:
 *		COND: !(i <= LIMIT)
 *		STEP: i += INC
 * upto loop:
 *		COND: !(i < LIMIT)
 *		STEP: i += INC
 * downto loop:
 *		COND: i < LIMIT
 *		STEP: i += -INC
 * downto loop:
 *		COND: i <= LIMIT
 *		STEP: i += -INC
 *
 * The exit condition of a ps-for loop depends on whether the step
 * increment is positive or negative. We MUST therefore know this at
 * compile time. This means that NUMBER must be an constant and that
 * COND must have the right operator depending on NUMBER.
 * LIMIT must be a loop independent expression since it will be moved
 * out of the loop.
 */

static stat *find_step(stat *s, identifier *id)
{
	stat *p, *step = 0;

	if (!s->u_stat.first) return 0;
	if (s->u_stat.last->flags == s_if) {
		if (!s->u_stat.last->u_if.t->dead)
			return 0;
		return find_step(s->u_stat.last->u_if.f,id);
	}

	for (p = s->u_stat.first ; p ; p = p->next) {
		switch (p->flags) {
		case s_expr:
			if (is_op_expr(p->u_expr.e,&op_assign_add) &&
			    (op1(p->u_expr.e)->flags == e_id) &&
			    (op1(p->u_expr.e)->u_id == id) &&
			    (op2(p->u_expr.e)->flags & e_number))
				step = p;
			break;
		}
	}
	return step;
}

int stat_for_loop(stat *s, frame out)
{
	stat *p, *q,*step;
	int upto;
	expr *limit, *stepexpr;
	identifier *id;
	double inc;

	/*CHECK SIDE EFFECT */
	if (s->flags != s_loop) return 0;
	p = s->u_loop.b->u_stat.first;
	if (!p) return 0;
	if (p->next) return 0;
	if (p->flags != s_if) return 0;
	if (!p->u_if.t->u_stat.first) return 0;
	if (p->u_if.t->u_stat.first->flags != s_exit) return 0;
	limit = p->u_if.c;
	if ((upto = is_op_expr(limit,&op_not)) != 0)
		limit = op1(limit);

	if (expr_depend(op2(limit),p->u_if.f))
		return 0;
	if (!(is_op_expr(limit,&op_lt) || is_op_expr(limit,&op_le))) return 0;
	if (!(op1(limit)->flags == e_id)) return 0;
	id = op1(limit)->u_id;
	if (id->storage != store_local) return 0;
	if (!(id->id.type->real->flags & t_number)) return 0;
	if (in(out,id->offset)) return 0;
	if (expr_use(op2(limit),id)) return 0;

	if (!(step = find_step(p->u_if.f,id))) return 0;

	stepexpr = step->u_expr.e;
	inc = op2(stepexpr)->u_num;
	if (upto && (inc <= 0)) return 0;
	if ((!upto) && (inc >= 0)) return 0;

	step->u_expr.e = 0;
	if (stat_use(p,id) & id_assigned) {
		step->u_expr.e = stepexpr;
		return 0;
	}
	for (q = step->next ; q ; q = q->next)
		if (stat_use(q,id)) break;
	if (q) {
		step->u_expr.e = stepexpr;
		return 0;
	}

	if ((upto && is_op_expr(limit,&op_lt)) ||
	    ((!upto) && is_op_expr(limit,&op_le))) {
		if ((abs(inc) != 1) || (id->id.type->real->flags != t_int)) {
			step->u_expr.e = stepexpr;
			return 0;
		}
		limit = expr_sub(expr_copy(op2(limit)),expr_int(inc));
	} else
		limit = expr_copy(op2(limit));

#ifdef DEBUG
	if (verbose) {
		extern char *inputfunc;

		fprintf(stderr,"LOOP DISCOVERED %s\n",inputfunc);
		fprintf(stderr,"var = %s, upto = %d, inc = %g, limit = ",
			id->id.nm,upto,inc);
		print_expr(stderr,limit);
		fprintf(stderr,"\n");
	}
#endif

	q = s->u_loop.b;
	s->flags = s_for;
	s->contains = s_for | (p->u_if.f->contains & ~s_exit);
	s->u_for.id = id;
	s->u_for.inc = inc;
	s->u_for.limit = limit;
	s->u_for.b = p->u_if.f;
	p->u_if.f = 0;
	del_stat(q);

	return 1;
}
