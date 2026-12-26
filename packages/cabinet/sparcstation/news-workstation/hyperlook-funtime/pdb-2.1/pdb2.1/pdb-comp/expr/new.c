#include <util.h>
#include <expr.h>
#include <ident.h>
#include <struct.h>
#include <class.h>
#include <context.h>

/****************************************************************************
 * File:   expr/new.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Creating new expressions (and parts thereof).
 * Expressions are evaluated and simplified as they are being
 * created (see also op/new.c and op/eval.c).
 */

/****************************************************************************
 * Constant expressions
 */

expr *expr_null()
{
	expr *e = NEW(expr,1);

	e->flags = e_null;
	e->type = &te_null;
	return e;
}

expr *expr_string(name *str)
{
	expr *e = NEW(expr,1);

	e->flags = e_string;
	e->type = &te_string;
	e->u_string = str;
	return e;
}

expr *expr_name(name *nm)
{
	expr *e = NEW(expr,1);

	e->flags = e_name;
	e->type = &te_name;
	e->u_name = nm;
	return e;
}

expr *expr_bool(int val)
{
	expr *e = NEW(expr,1);

	e->flags = e_bool;
	e->type = &te_bool;
	e->u_bool = val ? 1 : 0;
	return e;
}

expr *expr_num(texpr *tp, double val)
{
	expr *e = NEW(expr,1);

	e->flags = tp->real->flags;
	e->type = tp;
	e->u_num = val;
	return e;
}

expr *expr_array(int argc, expr **argv)
{
	expr *e;

	e = NEW(expr,1);
	e->flags = e_array;
	e->type = texpr_ptr(&te_any);
	e->u_array.argc = argc;
	e->u_array.argv = NEW(expr *,argc);
	copybytes(e->u_array.argv,argv,sizeof(expr *) * argc);
	return e;
}

/****************************************************************************
 * Other expression types
 */

expr *expr_cast(texpr *t, expr *e1)
{
	expr *e = NEW(expr,1);

	if (identical_texpr(t,e1->type))
		return e1;

	e->flags = e_cast;
	e->type = t;
	e->u_cast.type = t;
	e->u_cast.e = e1;
	return e;
}

expr *expr_id(identifier *id)
{
	expr *e = NEW(expr,1);

	if (!id)
		return expr_error();

	/*
	if (id->storage == store_static) {
		return expr_ptr(
			expr_id(find_static_class(ctx->self,
				id->id.nm)->classvar),
			expr_name(id->id.nm));
	}
	*/

	e->flags = e_id;
	e->type = id->id.type;
	e->u_id = id;
	id->used = 1;
	return e;
}

/****************************************************************************
 * Sizeof expression
 */

expr *expr_sizeof_texpr(texpr *t)
{
	if (!t) return expr_error();

	return expr_int(texpr_sizeof(t->real));
}

expr *expr_sizeof(expr *e)
{
	expr *r;

	if (!e) return expr_error();

	r = expr_sizeof_texpr(e->type->real);
	del_expr(e);
	return r;
}

/****************************************************************************
 * Classof expression
 */

expr *expr_classof_texpr(texpr *t)
{
	identifier *id;

	if (!t) return expr_error();
	if (t->real->flags & t_class) {
		if ((id = find_ident(t->real->u_class)) != 0)
			return expr_id(id);
		report(HERE,303,t->real->u_class);
		return expr_error();
	}
	if (t->real->flags & t_inst) {
		if ((id = find_ident(t->real->u_inst)) != 0)
			return expr_id(id);
		report(HERE,303,t->real->u_class);
		return expr_error();
	}
	report(HERE,304);
	return expr_error();
		
}

expr *expr_classof(expr *e)
{
	expr *r;
	if (!e) return expr_error();
	r = expr_classof_texpr(e->type);
	del_expr(e);
	return r;
}

/****************************************************************************
 * 'new' expression
 *	new ClassFoo(1,2)
 * becomes:
 *	ClassFoo->new(1,2)
 */

expr *expr_new(ident id, int argc, expr **argv)
{
	class *c;

	if ((c = find_class(id.nm)) != 0)
		return expr_func(expr_ptr(expr_id(c->classvar),
				expr_name(s2nm("new"))),argc,argv);
	report(id.p,303,id.nm);
	return expr_error();
}

/*********************************************************************
 * Create a new function call expression
 * Expand value struct arguments into their fields. For example:
 * 	void foo(Point p)
 * becomes:
 *	void foo(float,float)
 */

expr *expr_func(expr *e1, int argc, expr **argv)
{
	int i, n, ac = 0;
	texpr **at = 0;
	ident *id = 0;
	identifier *p;
	structure *s;
	expr *e;

	if ((e1->flags == e_func) && (e1->u_func.argc == 0))
		e1 = e1->u_func.e;

	/* count the arguments */
	for (ac = i = 0 ; i < argc ; i++)
		if (argv[i]->type->real->flags & t_struct) {
			if ((s = find_struct(argv[i]->type->real->u_struct)) != 0)
				ac += s->nr;
		} else
			ac++;

	/* expand the argument types */
	at = NEW(texpr *,ac);
	for (ac = i = 0 ; i < argc ; i++)
		if (argv[i]->type->real->flags & t_struct) {
			if ((s = find_struct(argv[i]->type->real->u_struct)) != 0)
				for (n = 0 ; n < s->nr ; n++, ac++)
					at[ac] = s->field[n].result;
		} else
			at[ac++] = argv[i]->type;

	/* find id */
	if (e1->flags == e_id)
		p = e1->u_id;
	else if (is_op_expr(e1,&op_ptr)) {
		if (op1(e1)->type->real->flags == t_inst) {
			class *c = find_class(op1(e1)->type->real->u_inst);
			p = find_class_member(c,op2(e1)->u_name);
			if (p->operator) {
				report(HERE,187,p->id.nm);
				goto fail;
			}
		} else {
			report(HERE,188);
			goto fail;
		}
	} else {
		if (is_op_expr(e1,&op_dot))
			report(HERE,189);
		else
			report(HERE,188);
		goto fail;
	}

	if (p->operator) {
		/* find the matching operator */
		for (; p ; p = p->collision) {
			if (p->id.argc != ac)
				continue;
			for (i = 0 ; i < ac ; i++) { 
				if (match_texpr(p->id.argv[i].type,at[i]) == 
						t_different)
					break;
			}
			if (i >= ac) {
				e1->u_id = p;
				break;
			}
		}
		if (!p) {
			report(HERE,186,e1->u_id->id.nm);
			goto fail;
		}
	}

	id = &p->id;

	if (id->argc != ac) {
		report(HERE,190,(id->argc < ac) ? "many" : "few",id->nm);
		goto fail;
	}

	/* argument type check and cast */
	for (ac = i = 0 ; i < argc ; i++)
		if (argv[i]->type->real->flags == t_struct) {
			if ((s = find_struct(argv[i]->type->real->u_struct)) != 0) {
				for (n = 0 ; n < s->nr ; n++, ac++)
					if (match_texpr(id->argv[ac].type->real,
						 at[ac]->real) == t_different) {
						report(HERE,191,i+1,id->nm);
						goto fail;
					}
			}
		} else if ((e = expr_cast_argument(id->argv[ac++].type->real,
							argv[i])) != 0)
			argv[i] = e;
		else
			goto fail;

	/* create the new expression */
	e = NEW(expr,1);
	e->flags = e_func;
	e->type = id->result;
	e->u_func.e = e1;
	e->u_func.argc = argc;
	e->u_func.argv = NEW(expr *,argc);
	copybytes(e->u_func.argv,argv,sizeof(expr *) * argc);
	DELETE(at);
	return e;

fail:
	if (at) DELETE(at);
	del_expr(e1);
	for (; argc-- ; argv++) del_expr(*argv);
	if (id)
		report(id->p,192,id->nm);
	return expr_error();
}
