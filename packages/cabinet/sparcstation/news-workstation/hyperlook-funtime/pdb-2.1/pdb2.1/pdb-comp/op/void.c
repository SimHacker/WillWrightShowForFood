#include <util.h>
#include <expr.h>

/************************************************************************
 * File:   op/void.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Cast operators to void.
 * Since the result is no longer needed it generally means (for
 * operators without side-effects) that the operation itself is
 * no longer needed.
 * For example:
 *	++a + foo(2,3);
 * Becomes:
	++a, foo(2,3);
 */

extern int value_computed;

/************************************************************************
 * Cast unary operator to void
 */

expr *to_void_uop(expr *e)
{
	expr	*e1;

	/* -e1 --> e1 */
	value_computed = 1;
	e1 = expr_to_void0(op1(e));
	del_expr_data(e);
	return e1;
}

/************************************************************************
 * Cast binary operator to void
 */

expr *to_void_binop(expr *e)
{
	expr *e1, *e2;

	/* e1 + e2 --> e1,e2 */
	if (e->u_op.op != &op_comma)
		value_computed = 1;

	e1 = expr_to_void0(op1(e));
	e2 = expr_to_void0(op2(e));
	del_expr_data(e);

	return (e1 && e2) ? expr_comma(e1,e2) : (e1 ? e1 : e2);
}

/************************************************************************
 * Cast ?: operator to void
 */

expr *to_void_cond(register expr *e)
{
	register expr *e1, *e2, *e3;

	/* (e1 ? e2 : e3) --> (e1 ? (void)e2 : (void)e3) */

	e2 = op2(e) = expr_to_void0(op2(e));
	e3 = op3(e) = expr_to_void0(op3(e));

	if (e2 || e3)
		return e;

	e1 = op1(e);
	del_expr_data(e);
	return expr_to_void0(e1);
}

/************************************************************************
 * Cast '++' operator to void
 */

expr *to_void_inc(register expr *e)
{
	/* e1++ --> e1 += 1 */

	e->u_op.op = &op_assign_add;
	op2(e) = expr_int(1);
	return expr_to_void0(e);
}

/************************************************************************
 * Cast '--' operator to void
 */

expr *to_void_dec(register expr *e)
{
	/* e1-- --> e1 += -1 */

	e->u_op.op = &op_assign_add;
	op2(e) = expr_int(-1);
	return expr_to_void0(e);
}
