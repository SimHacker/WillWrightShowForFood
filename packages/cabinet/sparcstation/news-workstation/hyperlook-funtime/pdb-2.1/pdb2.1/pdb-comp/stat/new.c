#include <util.h>
#include <stat.h>

/****************************************************************************
 * File:   stat/new.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Create new statements.
 * Optimizations are made during the creation of statements in a way
 * similar to expression optimization. Important is the stat_cat0, 
 * function. It is clever enough to do the following:
 *	if (c) 
 *		return 1;
 *	a = 3;
 * becomes:
 *	if (c)
 *		return 1;
 *	else
 *		a = 3;
 */

/****************************************************************************
 * Utillities
 */

int switch_nr = 1;

branch *find_branch(branch *b, expr *e)
{
	for (; b ; b = b->next)
		if (identical_expr(b->e,e))
			return b;
	return 0;
}

static stat *stat0(int flags, pos p)
{
	stat *s = NEW(stat,1);
	s->flags = flags;
	s->p = p;
	s->contains = flags;

	return s;
}

/****************************************************************************
 * Create a compound statement
 */

stat *stat_stat(stat *s)
{

	if (s) {
		stat *s1 = stat0(s_stat,s->p);
		stat *p;

		for (p = s ; p->next ; p = p->next)
			s1->contains |= p->contains;

		s1->u_stat.first = s;
		s1->u_stat.last = p;
		s1->dead = p->dead;
		s1->contains |= p->contains;
		return s1;
	} else
		return stat0(s_stat,HERE);
}

/****************************************************************************
 * Concatentate two statements
 */

stat *stat_cat0(stat *s1, stat *s2, int warn)
{
	stat *s;

	if (!s2->u_stat.first) {
		DELETE(s2);
		return s1;
	}
	if (!s1->u_stat.first) {
		*s1 = *s2;
		DELETE(s2);
		return s1;
	}
		
	if (s1->dead) {
		if (warn)
			report(s2->p,260);
		return s1;
	}

	s = s1->u_stat.last;
	if (s->flags == s_if) {
		if (s->u_if.t->dead) {
			s->contains |= s2->contains;
			s1->contains |= s2->contains;
			s->u_if.f = stat_cat0(s->u_if.f,s2,warn);
			s1->dead = s->dead = s->u_if.f->dead;
			return s1;
		}
		if (s->u_if.f->dead) {
			s->contains |= s2->contains;
			s1->contains |= s2->contains;
			s1->u_if.t = stat_cat0(s->u_if.t,s2,warn);
			s1->dead = s->dead = s->u_if.t->dead;
			return s1;
		}
	}

	s1->u_stat.last->next = s2->u_stat.first;
	s1->u_stat.last = s2->u_stat.last;
	s1->dead = s2->dead;
	s1->contains |= s2->contains;
	DELETE(s2);

	return s1;
}

/****************************************************************************
 * Create if statements
 */

stat *stat_if(pos p, expr *c, stat *t, stat *f)
{
	stat *s;

	if ((!t->u_stat.first) && (!f->u_stat.first))
		return stat_expr(p,expr_to_void(c));
	if (!t->u_stat.first)
		return stat_if(p,expr_not(c),f,t);
	if (is_op_expr(c,&op_and) && (stat_cost(f) <= 32)) {
		s = stat_if(p,op1(c),
			stat_if(p,op2(c),t,stat_copy(f)),f);
		DELETE(c);
		return s;
	}
	if (is_op_expr(c,&op_or) && (stat_cost(t) <= 32)) {
		s = stat_if(p,op1(c),t,
			stat_if(p,op2(c),stat_copy(t),f));
		DELETE(c);
		return s;
	}
	if (cmp_bool_expr(c,1)) {
		del_expr(c);
		return t;
	}
	if (cmp_bool_expr(c,0)) {
		del_expr(c);
		return f;
	}
	if ((!t->dead) && f->dead)
		return stat_if(p,expr_not(c),f,t);

	s = stat0(s_if,p);
	s->dead = t->dead && f->dead;
	s->contains = t->contains | f->contains;
	s->u_if.c = c;
	s->u_if.t = t;
	s->u_if.f = f;
	return stat_stat(s);
}

/****************************************************************************
 * Create loop statements
 */

stat *stat_loop(pos p, stat *b)
{
	stat *s;

	if (!b->u_stat.first) {
		report(p,261);
		return stat_empty(p);
	}
	if (b->dead)
		report(p,262);

	s = stat0(s_loop,p);
	s->dead = !(b->contains & s_exit);
	s->contains |= b->contains & ~s_exit;
	s->u_loop.b = b;
	return stat_stat(s);
}

/****************************************************************************
 * Create exit statements
 */

stat *stat_exit(pos p)
{
	stat *s = stat0(s_exit,p);

	s->dead = 1;
	return stat_stat(s);
}

/****************************************************************************
 * Create expression statements
 */

stat *stat_expr(pos p, expr *e)
{
	if ((e = expr_to_void(e)) != 0) {
		if (is_op_expr(e,&op_comma)) {
			expr *e1 = op1(e), *e2 = op2(e);
			del_expr_data(e);
			return stat_cat(stat_expr(p,e1),
					stat_expr(p,e2));
		} else {
			stat *s = stat0(s_expr,p);
			s->u_expr.e = e;
			return stat_stat(s);
		}
	} else
		return stat_empty(p);
}

/****************************************************************************
 * Create return statements
 */

stat *stat_return(pos p, texpr *t, expr *e)
{
	stat *s;

	if (t->real->flags & t_void) {
		if (e) {
			report(p,205);
			del_expr(e);
		}
		e = 0;
	} else {
		if (!e) {
			report(p,206);
			e = expr_error();
		} else
			e = expr_cast_implicit(t,e);
	}

	s = stat0(s_return,p);
	s->dead = 1;
	s->u_return.e = e;
	return stat_stat(s);
}

/****************************************************************************
 * Create forall statements
 */

stat *stat_forall(pos p, name *key, name *val, expr *e, stat *b)
{
	stat		*s;
	identifier	*id1 = 0, *id2 = 0;

	/* key must be defined as a local variable */
	if (key && ((!(id1 = find_ident(key))) ||
			(id1->storage != store_local))) {
		report(p,263,key);
		goto cleanup;
	}
	/* value must be defined as a local variable */
	if (val && ((!(id2 = find_ident(val))) ||
			(id2->storage != store_local))) {
		report(p,263,val);
		goto cleanup;
	}
	/* key & value must be different */
	if (key && (id1 == id2)) {
		report(p,264,key);
		goto cleanup;
	}
	if (b->u_stat.first == 0) {
		report(p,265);
		goto cleanup;
	}
	switch(e->type->real->flags) {
	case t_null:
		report(p,265);
		goto cleanup;
	case t_string:
		if (id1 && (!(id1->id.type->real->flags & t_number))) {
			report(p,266,key);
			report(id1->id.p,192,key);
			goto cleanup;
		}
		if (id2 && (!(id2->id.type->real->flags & t_number))) {
			report(p,266,val);
			report(id2->id.p,192,val);
			goto cleanup;
		}
		break;
	case t_array:
		if (id1 && (!(id1->id.type->real->flags & t_number))) {
			report(p,266,key);
			report(id1->id.p,192,key);
			goto cleanup;
		}
		if (id2 && (match_texpr(id2->id.type->real,
				e->type->real->u_ptr) == t_different)) {
			report(p,267,val,texpr_str(e->type->real->u_ptr,0));
			report(id2->id.p,192,val);
			goto cleanup;
		}
		break;
	case t_dict:
	case t_inst:
		if (id1 && (!(id1->id.type->real->flags & t_any))) {
			report(p,268,key);
			report(id1->id.p,192,key);
			goto cleanup;
		}
		if (id2 && (!(id2->id.type->real->flags & t_any))) {
			report(p,268,val);
			report(id2->id.p,192,val);
			goto cleanup;
		}
		break;
	default:
		report(p,269);
		goto cleanup;
	}

	s = stat0(s_forall,p);
	s->u_forall.key = id1;
	s->u_forall.val = id2;
	s->u_forall.e = e;
	s->u_forall.b = b;
	s->contains = b->contains & ~s_exit;
	if (id1) id1->used = 1;
	if (id2) id2->used = 1;

	if (id1 && (e->type->real->flags & (t_string|t_array))) {
		/* if a key is used an the forall type is char * or any * then
		   the key must be counted explicitly:
			forall (k;v;e) stat;
		   becomes:
			k = 0;
			forall(;v;e) {
				stat;
				k += 1;
			}
		*/
		s->u_forall.key = 0;
		s->u_forall.b = stat_cat(b,stat_expr(p,
				expr_post_inc(expr_id(id1))));
		s->contains = b->contains & ~s_exit;
		return stat_cat(stat_expr(p,
			expr_assign(expr_id(id1),expr_int(0))),stat_stat(s));
	}

	return stat_stat(s);

cleanup:
	del_expr(e);
	del_stat(b);
	return stat_empty(p);
}

/****************************************************************************
 * Create break statements
 */

stat *stat_break(pos p)
{
	stat *s = stat0(s_break,p);

	s->dead = 1;
	return stat_stat(s);
}

/****************************************************************************
 * Create switch statements
 */

stat *stat_switch(pos p, expr *e, branch *first)
{
	stat *s;
	branch *b1, *b2, *last = 0, *def = 0;
	int c, d;

	if (!first) {
		report(p,270);
		return stat_expr(p,e);
	}

	/* check for duplicate case values */
	for (b1 = first ; b1 ; b1 = b1->next) {
		if (b1->next) 
			b1->next->prev = b1;
		else
			last = b1;
		if (!b1->e) {
			if (def) {
				report(p,271);
				goto cleanup;
			}
			def = b1;
		} else {
			for (b2 = b1->next ; b2 ; b2 = b2->next)
				if (identical_expr(b1->e,b2->e)) {
					report(b2->p,272);
					report(b1->p,273);
					goto cleanup;
				}
		}
	}

	/* remove labels around the default label */
	if (def) {
		while ((!def->s->u_stat.first) && (b1 = def->next)) {
			del_expr(b1->e);
			del_stat(def->s);
			def->s = b1->s;
			if ((def->next = b1->next) != 0)
				def->next->prev = def;
			else
				last = def;
			DELETE(b1);
		}

		while ((b1 = def->prev) && (!b1->s->u_stat.first)) {
			del_expr(b1->e);
			del_stat(b1->s);
			if ((def->prev = b1->prev) != 0)
				def->prev->next = def;
			else
				first = def;
			DELETE(b1);
		}
	}

	/* build continuation statements and set status */
	for (c = 0, d = def?1:0, b1 = last ; b1 ; b1 = b1->prev) {
		c |= b1->s->contains;
		if (!b1->s->dead) {
			d = 0;
			if ((b2 = b1->next) != 0) {
				if (b2->s->u_stat.first->flags == s_cont)
					b2 = find_branch(first,
						b2->s->u_stat.first->u_cont.e);
				s = stat0(s_cont,p);
				s->u_cont.nr = switch_nr;
				s->u_cont.e = expr_copy(b2->e);
				s->contains |= b2->s->contains;
				s->dead = b2->s->dead;
				s = stat_stat(s);
				b1->s = stat_cat(b1->s,s);
			} else
				b1->s = stat_cat(b1->s,stat_break(p));
		} else
			if (b1->s->contains & s_break) 
				d = 0;
	}

	s = stat0(s_switch,p);
	s->u_switch.first = first;
	s->u_switch.last = last;
	s->u_switch.def = def;
	s->u_switch.e = e;
	s->u_switch.nr = switch_nr++;
	s->contains = (c & ~(s_break|s_cont)) | s_switch;
	s->dead = d;
	return stat_stat(s);

cleanup:
	del_expr(e);
	while ((b1 = first) != 0) {
		first = b1->next;
		del_expr(b1->e);
		del_stat(b1->s);
		DELETE(b1);
	}
	return stat_empty(p);
}

branch *stat_branch(pos p, texpr *t, expr *e, stat *s)
{
	branch *b;
	if (e) {
		if (!(e = expr_cast_implicit(t,e))) 
			goto fail;
		if (!is_const_expr(e)) {
			report(p,207);
			goto fail;
		}
	}
	b = NEW(branch,1);
	b->p = p;
	b->s = s;
	b->e = e;
	return b;

fail:
	del_expr(e);
	del_stat(s);
	return 0;
}
