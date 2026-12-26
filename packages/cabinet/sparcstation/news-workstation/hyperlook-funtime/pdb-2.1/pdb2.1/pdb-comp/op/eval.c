#include <util.h>
#include <expr.h>

/*********************************************************************
 * File:   op/eval.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Evaluate and Simplify expressions 
 *
 * An attempt is made to rewrite expressions moving
 * constants to the right. (simple_expr)
 *
 * Operations on constant terms are evaluated. (eval_...)
 * The order of expressions with side effect must not
 * be changed. For example
 *	f(x) == g(y)
 * cannot be rewritten as:
 *	g(y) == f(x)
 *
 * Also note that when omitting expressions (omit_expr) we
 * must be careful not to delete expressions with side effects.
 * for example:
 *	b = (a++ * 0)
 * can be rewritten as:
 *	b = (a++,0)
 */

#define evaluate(n)	\
	eval_ ## n (operator *op,register expr *e1, register expr *e2, expr *e3)

/*********************************************************************
 * Legally omit a (sub)expression
 * Omit as much of e1 as possible leaving e2.
 */

static expr *omit_expr(expr *e1, expr *e2)
{
	e1 = expr_to_void(e1);
	return e1 ? expr_comma(e1,e2) : e2;
}

/*********************************************************************
 * Simplify expressions 
 * Can only be applied to operators with the appropriate associativity
 */

static expr *simple_expr(operator *op, register expr *e1, register expr *e2)
{
	register expr *e;

	if (is_num_expr(e1)) {
		/* (num op a) = (a op num) */
		return expr_op2(op,e2,e1);
	}

	if (is_op_expr(e2,op)) {
		/* (a op (b op c)) = ((a op b) op c) */
		e = expr_op2(op,e1,op1(e2));
		e = expr_op2(op,e,op2(e2));
		del_expr_data(e2);
		return e;
	}

	if (is_op_expr(e1,op)) {
		if (is_num_expr(op2(e1))) {
			if (is_num_expr(e2)) {
				/* ((a op num) op num) = (a op (num op num)) */
				op2(e1) = expr_op2(op,op2(e1),e2);
				return e1;
			} else {
				/* ((a op num) op b) = ((a op b) op num) */
				e2 = expr_op2(op,op1(e1),e2);
				e = expr_op2(op,e2,op2(e1));
				del_expr_data(e1);
				return e;
			}
		}
	}
	return 0;
}

/*********************************************************************
 * arithmetic
 */

expr *evaluate(add)
{
	switch (e1->flags | e2->flags) {
	case e_number:
	case e_float:
	case e_int:
		e1->u_num += e2->u_num;
		del_expr(e2);
		e1->flags = (e1->u_num == (int)e1->u_num) ? e_int : e_float;
		e1->type = (e1->u_num == (int)e1->u_num) ? &te_int : &te_float;
		return e1;
	}

	if (cmp_num_expr(e2,0)) {
		/* (a + 0) = a */
		del_expr(e2);
		return e1;
	}

	return simple_expr(&op_add,e1,e2);
}

expr *evaluate(mul)
{
	switch (e1->flags | e2->flags) {
	case e_number:
	case e_float:
	case e_int:
		e1->u_num *= e2->u_num;
		del_expr(e2);
		e1->flags = (e1->u_num == (int)e1->u_num) ? e_int : e_float;
		e1->type = (e1->u_num == (int)e1->u_num) ? &te_int : &te_float;
		return e1;
	}

	if (cmp_num_expr(e2,0)) {
		/* (a * 0) = 0 */
		return omit_expr(e1,e2);
	}
	if (cmp_num_expr(e2,1)) {
		/* (a * 1) = a */
		del_expr(e2);
		return e1;
	}

	return simple_expr(&op_mul,e1,e2);
}

expr *evaluate(div)
{
	if (cmp_num_expr(e2,0)) {
		/* (a / 0) = 0 */
		report(HERE,150);
		del_expr(e2);
		return e1;
	}

	switch (e1->flags | e2->flags) {
	case e_number:
	case e_float:
	case e_int:
		e1->u_num /= e2->u_num;
		del_expr(e2);
		e1->flags = (e1->u_num == (int)e1->u_num) ? e_int : e_float;
		e1->type = (e1->u_num == (int)e1->u_num) ? &te_int : &te_float;
		return e1;
	}

	if (cmp_num_expr(e2,1)) {
		/* (a / 1) = a */
		del_expr(e2);
		return e1;
	}
	if (cmp_num_expr(e1,0)) {
		/* (0 / a) = 0 */
		return omit_expr(e2,e1);
	}
	return 0;
}

expr *evaluate(mod)
{
	if (cmp_num_expr(e2,0)) {
		/* (a % 0) = 0 */
		report(HERE,150);
		del_expr(e2);
		return e1;
	}

	switch (e1->flags | e2->flags) {
	case e_number:
	case e_float:
	case e_int:
		e1->u_num = (long)e1->u_num % (long)e2->u_num;
		del_expr(e2);
		e1->flags = (e1->u_num == (int)e1->u_num) ? e_int : e_float;
		e1->type = (e1->u_num == (int)e1->u_num) ? &te_int : &te_float;
		return e1;
	}

	return 0;
}

expr *evaluate(neg)
{
	register expr *e;

	if (is_num_expr(e1)) {
		/* (-num) = num */
		e1->u_num = -e1->u_num;
		return e1;
	}
	if (is_op_expr(e1,&op_neg)) {
		/* (- ( - a)) = a */
		e = op1(e1);
		del_expr_data(e1);
		return e;
	}
	if (is_op_expr(e1,&op_add)) {
		/* -(a + b) = (-a + -b) */
		e2 = expr_neg(op1(e1));
		e3 = expr_neg(op2(e1));
		del_expr_data(e1);
		return expr_add(e2,e3);
	}
	if (is_op_expr(e1,&op_mul)) {
		/* -(a*b) == (a * -b) */
		e2 = op1(e1);
		e3 = expr_neg(op2(e1));
		del_expr_data(e1);
		return expr_mul(e2,e3);
	}
	if (is_op_expr(e1,&op_div)) {
		/* -(a/b) == (-a / b) */
		e2 = expr_neg(op1(e1));
		e3 = op2(e1);
		del_expr_data(e1);
		return expr_div(e2,e3);
	}
	return 0;
}

/*********************************************************************
 * bitwise
 */

#define eval_bitwise(op)	\
	switch(e1->flags | e2->flags) {\
	case e_int:\
		e1->u_num = (long)e1->u_num op (long)e2->u_num;\
		del_expr(e2);\
		return e1;\
	}

expr *evaluate(bitor)
{
	eval_bitwise(|);

	if (cmp_num_expr(e2,0)) {
		/* (a | 0) = a */
		del_expr(e2);
		return e1;
	}

	return simple_expr(&op_bitor,e1,e2);
}

expr *evaluate(bitand)
{
	eval_bitwise(&);

	if (cmp_num_expr(e2,0)) {
		/* (a & 0) = 0 */
		return omit_expr(e1,e2);
	}

	return simple_expr(&op_bitand,e1,e2);
}

expr *evaluate(bitxor)
{
	eval_bitwise(^);

	if (cmp_num_expr(e2,0)) {
		/* (a ^ 0) = a */
		del_expr(e2);
		return e1;
	}

	return simple_expr(&op_bitxor,e1,e2);
}

expr *evaluate(lshift)
{
	switch(e1->flags | e2->flags) {
	case e_int:
		if (e2->u_num >= 0)
			e1->u_num = (long)e1->u_num << (long)e2->u_num;
		else
			e1->u_num = (long)e1->u_num >> (long)(-e2->u_num);
		del_expr(e2);
		return e1;
	}

	if (cmp_num_expr(e2,0)) {
		/* (a << 0) = a */
		del_expr(e2);
		return e1;
	}
	if (is_op_expr(e1,&op_lshift)) {
		/* ((a << n) << m) == (a << (n + m)) */
		e3 = expr_add(op2(e1),e2);
		e2 = op1(e1);
		del_expr_data(e1);
		return expr_lshift(e2,e3);
	}

	return 0;
}

expr *evaluate(bitnot)
{
	register expr *e;

	if (is_num_expr(e1)) {
		/* (~num) = num */
		e1->u_num = ~((long)e1->u_num);
		return e1;
	}

	if (is_op_expr(e1,&op_bitnot)) {
		e = op1(e1);
		del_expr_data(e1);
		return e;
	}

	return 0;
}

/*********************************************************************
 * boolean operators
 */

#define eval_boolean(op)	\
	switch (e1->flags | e2->flags) {\
	case e_bool:\
		e1->u_bool = (e1->u_bool op e2->u_bool) ? 1 : 0;\
		del_expr(e2);\
		return e1;\
	}

expr *evaluate(and)
{
	eval_boolean(&&);

	if (cmp_bool_expr(e1,0)) {
		/* (0 && a) = 0 */
		return omit_expr(e2,e1);
	}
	if (cmp_bool_expr(e2,0)) {
		/* (a && 0) = 0 */
		return omit_expr(e1,e2);
	}
	if (cmp_bool_expr(e1,1)) {
		/* (1 && a) = a */
		del_expr(e1);
		return e2;
	}
	if (cmp_bool_expr(e2,1)) {
		/* (a && 1) = a */
		del_expr(e2);
		return e1;
	}
	if (is_op_expr(e1,&op_and)) {
		/* ((a && b) && c) = (a && (b && c)) */
		op2(e1) = expr_op2(&op_and,op2(e1),e2);
		return e1;
	}

	return 0;
}

expr *evaluate(or)
{
	eval_boolean(||);

	if (cmp_bool_expr(e1,0)) {
		/* (0 || a) = a */
		del_expr(e1);
		return e2;
	}
	if (cmp_bool_expr(e2,0)) {
		/* (a || 0) = a */
		del_expr(e2);
		return e1;
	}
	if (cmp_bool_expr(e1,1)) {
		/* (1 || a) = 1 */
		return omit_expr(e2,e1);
	}
	if (cmp_bool_expr(e2,1)) {
		/* (a || 1) = 1 */
		return omit_expr(e1,e2);
	}
	if (is_op_expr(e1,&op_or)) {
		/* ((a || b) || c) = (a || (b || c)) */
		op2(e1) = expr_op2(&op_or,op2(e1),e2);
		return e1;
	}

	return 0;
}

expr *evaluate(not)
{
	if (is_bool_expr(e1)) {
		/* (!bool) = bool */
		e1->u_bool = e1->u_bool ? 0 : 1;
		return e1;
	}

	if (is_op_expr(e1,&op_not)) {
		/* (!(!e)) == e */
		e2 = op1(e1);
		del_expr_data(e1);
		return e2;
	}

	return 0;
}

/*********************************************************************
 * relational operators
 */

#define eval_relational(op)	\
	switch (e1->flags | e2->flags) {\
	case e_int:\
	case e_float:\
	case e_number:\
		e1->u_bool = (e1->u_num op e2->u_num) ? 1 : 0;\
		e1->flags = e_bool;\
		e1->type = &te_bool;\
		del_expr(e2);\
		return e1;\
	}

expr *evaluate(le)
{
	eval_relational(<=);

	/* (expr <= id) --> (id >= expr) */
	if ((e1->flags != e_id) && (e2->flags == e_id))
		return expr_ge(e2,e1);

	return 0;
}

expr *evaluate(lt)
{
	eval_relational(<);

	/* (expr < id) --> (id > expr) */
	if ((e1->flags != e_id) && (e2->flags == e_id))
		return expr_gt(e2,e1);

	return 0;
}

/*********************************************************************
 * comparison operators
 */

expr *evaluate(eq)
{
	switch (e1->flags | e2->flags) {
	case e_int:
	case e_float:
	case e_number:
		e1->u_bool = (e1->u_num == e2->u_num) ? 1 : 0;
		break;
	case e_bool:
		e1->u_bool = (e1->u_bool == e2->u_bool) ? 1 : 0;
		break;
	case e_name:
		e1->u_bool = (e1->u_name == e2->u_name) ? 1 : 0;
		break;
	case e_string:
		e1->u_bool = (e1->u_string == e2->u_string) ? 1 : 0;
		break;
	case e_null:
		e1->u_bool = 1;
		break;
	default:
		return 0;
	}
	e1->flags = e_bool;
	e1->type = &te_bool;
	del_expr(e2);
	return e1;
}

/*********************************************************************
 * conditional operators
 */

expr *evaluate(cond)
{
	if (cmp_bool_expr(e1,0)) {
		/* (0 ? a : b) = b */
		return omit_expr(e2,e3);
	}
	if (cmp_bool_expr(e2,1) && cmp_bool_expr(e3,0)) {
		/* (a ? true : false) = a */
		del_expr(e2);
		del_expr(e3);
		return e1;
	}
	if (cmp_bool_expr(e2,0) && cmp_bool_expr(e3,1)) {
		/* (a ? false : true) = a */
		del_expr(e2);
		del_expr(e3);
		return expr_not(e1);
	}
	if (identical_expr(e2,e3) && (!expr_side_effect(e2,1))) {
		/* (c ? a : a) = (c, a) */
		del_expr(e3);
		return expr_comma(e1,e2);
	}
	return 0;
}

/*********************************************************************
 * index operators
 */

expr *evaluate(index)
{
	if (!(is_num_expr(e2) && (e1->type->real->flags & (t_string|t_array))))
		return 0;

	if (e2->u_num < 0) {
		report(HERE,151);
		del_expr(e2);
		return expr_index(e1,expr_int(0));
	}
	if (is_array_expr(e1)) {
		int i = e2->u_num;
		if (i >= e1->u_array.argc) {
			report(HERE,152);
			del_expr(e1);
			del_expr(e2);
			return expr_error();
		}
		return 0;
	}
	if (is_string_expr(e1)) {
		int i = e2->u_num;
		if (i >= namelen(e1->u_string)) {
			report(HERE,153);
			del_expr(e1);
			del_expr(e2);
			return expr_error();
		}
		i = e1->u_string[i];
		del_expr(e1);
		del_expr(e2);
		return expr_char(i);
	}
	return 0;
}

/*********************************************************************
 * assignment operators
 */

#define check_assign_op(op,nw)	\
	if (is_op_expr(e2,(op)) &&\
		identical_expr(e1,op1(e2)) && (!expr_side_effect(e1,1))) {\
		del_expr(e1); e1 = (nw);\
		del_expr_data(e2);\
		return e1;\
	}
	

expr *evaluate(assign)
{
	check_assign_op(&op_add,expr_assign_add(op1(e2),op2(e2)));
	check_assign_op(&op_mul,expr_assign_mul(op1(e2),op2(e2)));
	check_assign_op(&op_div,expr_assign_div(op1(e2),op2(e2)));
	check_assign_op(&op_mod,expr_assign_mod(op1(e2),op2(e2)));
	check_assign_op(&op_lshift,expr_assign_lshift(op1(e2),op2(e2)));
	check_assign_op(&op_bitand,expr_assign_and(op1(e2),op2(e2)));
	check_assign_op(&op_bitxor,expr_assign_xor(op1(e2),op2(e2)));
	check_assign_op(&op_bitor,expr_assign_or(op1(e2),op2(e2)));

	if (identical_expr(e1,e2) && (!expr_side_effect(e1,1))) {
		/* (x = x) --> x */
		del_expr(e2);
		return e1;
	}
	return 0;
}

expr *evaluate(assign_add)
{
	if (cmp_num_expr(e2,0)) {
		/* (a += 0) == a */
		del_expr(e2);
		return e1;
	}
	return 0;
}

expr *evaluate(assign_mul)
{
	if (cmp_num_expr(e2,1)) {
		/* (a *= 1) == a */
		del_expr(e2);
		return e1;
	}
	if (cmp_num_expr(e2,0)) {
		/* (a *= 0) == (a = 0) */
		return expr_assign(e1,e2);
	}
	return 0;
}

expr *evaluate(assign_div)
{
	if (cmp_num_expr(e2,1)) {
		/* (a /= 1) == a */
		del_expr(e2);
		return e1;
	}
	if (cmp_num_expr(e2,0)) {
		/* (a /= 0) == 0 */
		report(HERE,150);
		del_expr(e1);
		return e2;
	}
	return 0;
}

expr *evaluate(assign_mod)
{
	if (cmp_num_expr(e2,1) || cmp_num_expr(e2,-1)) {
		/* (a %= 1) == 0 */
		/* (a %= -1) == 0 */
		del_expr(e1);
		del_expr(e2);
		return expr_int(0);
	}
	if (cmp_num_expr(e2,0)) {
		/* (a %= 0) == 0 */
		report(HERE,150);
		del_expr(e1);
		return e2;
	}
	return 0;
}

expr *evaluate(assign_lshift)
{
	if (cmp_num_expr(e2,0)) {
		/* (a <<= 0) == a */
		del_expr(e2);
		return e1;
	}
	return 0;
}

expr *evaluate(assign_and)
{
	if (cmp_num_expr(e2,0)) {
		/* (a &= 0) == 0 */
		del_expr(e1);
		return e2;
	}
	return 0;
}

expr *evaluate(assign_xor)
{
	if (cmp_num_expr(e2,0)) {
		/* (a ^= 0) == a */
		del_expr(e2);
		return e1;
	}
	return 0;
}

expr *evaluate(assign_or)
{
	if (cmp_num_expr(e2,0)) {
		/* (a |= 0) == a */
		del_expr(e2);
		return e1;
	}
	return 0;
}
