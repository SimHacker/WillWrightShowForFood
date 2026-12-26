#include <util.h>
#include <expr.h>
#include <ident.h>
#include <struct.h>
#include <class.h>

/****************************************************************************
 * File:   op/new.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * create operator based expressions
 * This is done for each operator in the following way:
 *
 * 1) Check the argument types. If an argument type is wrong, it is
 *    replaced by a constant of the proper type.
 * 2) An attempt is made to evaluate/simplify the operation. If this is
 *    successful the return the result. (eval.c)
 * 3) The operator expression created and returned.
 *
 * Because of the evaluation/simplification which occurs while creating
 * the operator expression, you might not get what you asked for but
 * it will be of the same value/semantics.
 *
 * NOTE:
 * To simpifly things some operators are rewritten in terms of
 * other operators. For example the '-' operator is completly
 * replaced by the '+' operator:
 *	a + b		--> 	a + -b
 * This make the compiler a lot simpler.
 */

extern int value_computed;
int simplify_expr = 1;

/*********************************************************************
 * macros
 */

#define creator(o)	\
	create_ ## o (operator *op, register expr *e1,\
			register expr *e2, expr *e3)

#define is_lvalue(e)	\
	(((e)->flags == e_id) ||\
	 is_op_expr(e,&op_ptr) ||\
	 is_op_expr(e,&op_index))

#define check_type(e,t,te)\
		if (e->type->real->flags & ~(t)) \
			(e) = expr_cast_implicit((te),e); 

#define check_int(e) 		check_type(e,t_int,&te_int)
#define check_float(e) 		check_type(e,t_float,&te_float)
#define check_number(e)		check_type(e,t_number,&te_int)
#define check_bool(e)		check_type(e,t_bool,&te_bool)

#define simplify()	\
	((simplify_expr && op->eval) ? ((*op->eval)(op,e1,e2,e3)) : 0)

#define arg_types(e1,e2)	\
	(e1->type->real->flags | e2->type->real->flags)

#define create_op(e,tp)	\
	if (((e) = simplify()) != 0)	return (e);\
	(e) = NEW(expr,1);	\
	(e)->flags = e_op;	\
	(e)->type = (tp);	\
	(e)->u_op.op = op;	\

#define create_op1(tp)	\
	{register expr *e;	\
	create_op(e,tp);	\
	op1(e) = e1;	\
	return (e);}

#define create_op2(tp)	\
	{register expr *e;	\
	create_op(e,tp);	\
	op1(e) = e1;	\
	op2(e) = e2;	\
	return (e);}

#define create_op3(tp)	\
	{register expr *e;	\
	create_op(e,tp);	\
	op1(e) = e1;	\
	op2(e) = e2;	\
	op3(e) = e3;	\
	return (e);}

/*********************************************************************
 * Arithmetic operators
 */

expr *creator(num)
{
	/* binary operator on numbers */

	if (arg_types(e1,e2) & t_float) {
		check_float(e1);
		check_float(e2);
	} else {
		check_int(e1);
		check_int(e2);
	}

	create_op2(((arg_types(e1,e2) & t_float) ? &te_float : &te_int));
}

expr *creator(div)
{
	/* binary div on numbers */

	if (arg_types(e1,e2) & t_float) {
		check_float(e1);
		check_float(e2);
	} else {
		check_int(e1);
		check_int(e2);
	}

	create_op2(&te_float);
}

expr *creator(unum)
{
	/* unary operator on number */

	check_number(e1);

	create_op1(((e1->type->real->flags & t_float) ? &te_float : &te_int));
}

expr *creator(int)
{
	/* binary operator on integers */

	check_int(e1);
	check_int(e2);

	create_op2(&te_int);
}

expr *creator(uint)
{
	/* unary operator on integer */
	check_int(e1);

	create_op1(&te_int);
}

/*********************************************************************
 * boolean operators
 */

expr *creator(bool)
{
	/* binary operator on booleans */

	check_bool(e1);
	check_bool(e2);

	create_op2(&te_bool);
}

expr *creator(ubool)
{
	/* unary operator on boolean */

	check_bool(e1);

	create_op1(&te_bool);
}

expr *creator(cmp)
{
	/* binary cmp operator */

	if (arg_types(e1,e2) & t_float) {
		check_float(e1);
		check_float(e2);
	} else {
		check_int(e1);
		check_int(e2);
	}

	create_op2(&te_bool);
}

expr *creator(eq)
{
	/* binary eq operator */

	create_op2(&te_bool);
}

/*********************************************************************
 * ?: operator
 */

expr *creator(cond)
{
	/* 3-ary ?: operator */

	check_bool(e1);

	switch (e2->type->real->flags | e3->type->real->flags) {
	case t_int:
	case t_float:
	case t_string:
	case t_null:
	case t_any:
		break;
	case t_number:
		if (e2->type->real->flags == t_int)
			e2 = expr_cast_implicit(&te_float,e2);
		else
			e3 = expr_cast_implicit(&te_float,e3);
		break;
	case t_name|t_null:
	case t_dict|t_null:
	case t_inst|t_null:
	case t_array|t_null:
	case t_string|t_null:
		if (e2->type->real->flags == t_null)
			e2 = expr_cast_implicit(e3->type,e2);
		else
			e3 = expr_cast_implicit(e2->type,e3);
		break;
	case t_inst:
	case t_dict:
	case t_array:
		if (!identical_texpr(e2->type->real,e3->type->real)) {
			report(HERE,154);
			e3 = expr_cast_implicit(e2->type,e3);
		}
	}

	create_op3(e2->type);
}

expr *creator(comma)
{
	/* binary comma operator */

	e1 = expr_to_void(e1);

	if (value_computed)
		report(HERE,155);
	if (!e1)
		return e2;

	create_op2(e2->type);
}

/*********************************************************************
 * access operators
 */

expr *creator(index)
{
	register texpr *t;

	/* binary '[]' operator */

	switch(e1->type->real->flags) {
	case t_string:
		check_int(e2);
		t = &te_char;
		break;
	case t_inst:
	case t_dict:
		t = &te_any;
		break;
	case t_array:
		check_int(e2);
		t = e1->type->real->u_ptr;
		break;
	default:
		report(HERE,156);
		del_expr(e1);
		del_expr(e2);
		return expr_error();
	}
	create_op2(t);
}

expr *creator(ptr)
{
	/* binary '->' operator */

	/* check argument types */
	if (e1->type->real->flags == t_struct)
		report(HERE,157,e1->type->real->u_struct); 
	else if (e2->flags != e_name)
		report(HERE,158);
	else if (e1->type->real->flags == t_dict) {
		structure *s;
		ident *id;

		if (!(s = find_struct(e1->type->real->u_struct)))
			report(HERE,159,e1->type->real->u_struct);
		else if (!(id = find_field(s,e2->u_name)))
			report(HERE,160,s->id.nm,e2->u_name);
		else {
			create_op2(id->type);
		}
	} else if (e1->type->real->flags == t_inst) {
		class *c;
		identifier *id;

		if (!(c = find_class(e1->type->real->u_inst)))
			report(HERE,312,e1->type->real->u_inst);
		else if (!(id = find_class_member(c,e2->u_name)))
			report(HERE,315,c->id.nm,e2->u_name);
		else {
			create_op2(id->id.type);
		}
	} else {
		report(HERE,161,texpr_str(e1->type->real,0)); 
	}
	del_expr(e1);
	del_expr(e2);
	return expr_error();
}

expr *creator(dot)
{
	structure *s;
	ident *id;

	/* binary '.' operator */

	/* check argument types */
	if (e1->type->real->flags == t_dict)
		report(HERE,162,e1->type->real->u_struct); 
	else if (e1->type->real->flags == t_inst)
		report(HERE,163,e1->type->real->u_inst); 
	else if (e1->type->real->flags != t_struct)
		report(HERE,164);
	else if (e2->flags != e_name)
		report(HERE,165);
	else if (!(s = find_struct(e1->type->real->u_struct)))
		report(HERE,166,e1->type->real->u_struct);
	else if (!(id = find_field(s,e2->u_name)))
		report(HERE,160,s->id.nm,e2->u_name);
	else if (e1->flags == e_id) {
		char buf[128];
		identifier *p;
		sprintf(buf,"%s.%s",e1->u_id->id.nm,e2->u_name);
		del_expr(e1);
		del_expr(e2);
		if ((p = find_ident(str2name(buf))) != 0)
			return expr_id(p);
		else {
			report(HERE,280,buf);
			return expr_error();
		}
	} else {
		create_op2(id->type);
	}
	del_expr(e1);
	del_expr(e2);
	return expr_error();
}

/*********************************************************************
 * assignment operators
 */

expr *creator(inc)
{
	/* unary '++' or '--' operator */

	if (e1->flags == e_cast) {
		/* (((type)x)++) == (x++) */
		e2 = expr_op1(op,e1->u_cast.e);
		DELETE(e1);
		return e2;
	}

	if (!is_lvalue(e1)) {
		report(HERE,167,op->name);
		goto fail;
	}

	if (!(e1->type->real->flags & t_number)) {
		report(HERE,168,op->name);
		goto fail;
	}

	create_op1(e1->type);

fail:
	del_expr(e1);
	del_expr(e2);
	return expr_error();
}

expr *creator(assign)
{
	/* binary '=' operator */

	if (e1->flags == e_cast) {
		/* (((type)x) = e) == (x = e) */
		e2 = expr_assign(e1->u_cast.e,e2);
		DELETE(e1);
		return e2;
	}

	if (!is_lvalue(e1)) {
		report(HERE,167,op->name);
		goto fail;
	}

	e2 = expr_cast_implicit(e1->type,e2);
	create_op2(e2->type);
fail:
	del_expr(e1);
	del_expr(e2);
	return expr_error();
}

#define create_assign_op(f)	\
	if (e1->flags == e_cast) {\
		e2 = expr_assign(e1->u_cast.e,e2);\
		DELETE(e1);\
		return e2;\
	}\
	if (!is_lvalue(e1)) {\
		report(HERE,167,op->name);\
		goto fail;\
	}\
	if (!(e1->type->real->flags & (f))) {\
		if ((f) == t_number)\
			report(HERE,168,op->name);\
		else\
			report(HERE,169,op->name);\
		goto fail;\
	}

expr *creator(assign_add)
{
	/* binary '+=' */
	create_assign_op(t_number);
	e2 = expr_cast_implicit(e1->type,e2);
	create_op2(e2->type);
fail:
	del_expr(e1);
	del_expr(e2);
	return expr_error();
}

expr *creator(assign_mul)
{
	/* binary '*=' */
	create_assign_op(t_number);
	create_op2(e2->type);
fail:
	del_expr(e1);
	del_expr(e2);
	return expr_error();
}

expr *creator(assign_div)
{
	/* binary '*=' */
	create_assign_op(t_number);
	create_op2(e2->type);
fail:
	del_expr(e1);
	del_expr(e2);
	return expr_error();
}

expr *creator(assign_mod)
{
	/* binary '*=' */
	create_assign_op(t_int);
	create_op2(e2->type);
fail:
	del_expr(e1);
	del_expr(e2);
	return expr_error();
}

expr *creator(assign_lshift)
{
	/* binary '*=' */
	create_assign_op(t_int);
	create_op2(e2->type);
fail:
	del_expr(e1);
	del_expr(e2);
	return expr_error();
}

expr *creator(assign_and)
{
	/* binary '*=' */
	create_assign_op(t_int);
	create_op2(e2->type);
fail:
	del_expr(e1);
	del_expr(e2);
	return expr_error();
}

expr *creator(assign_xor)
{
	/* binary '*=' */
	create_assign_op(t_int);
	create_op2(e2->type);
fail:
	del_expr(e1);
	del_expr(e2);
	return expr_error();
}

expr *creator(assign_or)
{
	/* binary '*=' */
	create_assign_op(t_int);
	create_op2(e2->type);
fail:
	del_expr(e1);
	del_expr(e2);
	return expr_error();
}
