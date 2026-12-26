#include <util.h>
#include <expr.h>

/****************************************************************************
 * File:   expr/cmp.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Compare expressions.
 *
 * Return true if both expressions are identical 
 * NOTE: two NULL expressions are also considered to be identical
 */

int identical_expr(register expr *e1, register expr *e2)
{
	int	n;


	if (e1 == e2)
		return 1;
	if (!(e1 && e2))
		return 0;
	if (e1->flags != e2->flags)
		return 0;
	if (!identical_texpr(e1->type,e2->type))
		return 0;

	switch (e1->flags) {
	case e_int:
	case e_float:
		return e1->u_num == e2->u_num;
	case e_bool:
		return e1->u_bool == e2->u_bool;
	case e_string:
		return e1->u_string == e2->u_string;
	case e_name:
		return e1->u_name == e2->u_name;
	case e_id:
		return e1->u_id == e2->u_id;
	case e_cast:
		return identical_texpr(e1->u_cast.type,e2->u_cast.type) &&
		       identical_expr(e1->u_cast.e,e2->u_cast.e);
	case e_op:
		return (e1->u_op.op == e2->u_op.op) &&
			identical_expr(op1(e1),op1(e2)) &&
			identical_expr(op2(e1),op2(e2)) &&
			identical_expr(op3(e1),op3(e2));
	case e_func:
		if (e1->u_func.argc != e1->u_func.argc)
			return 0;
		if (!identical_expr(e1->u_func.e,e2->u_func.e))
			return 0;
		for (n = 0 ; n < e1->u_func.argc ; n++)
			if (!identical_expr(e1->u_func.argv[n],
					    e2->u_func.argv[n]))
					return 0;
		return 1;
	case e_array:
		if ((e1->u_array.argc != e1->u_array.argc))
			return 0;
		for (n = 0 ; n < e1->u_array.argc ; n++)
			if (!identical_expr(e1->u_array.argv[n],
					    e2->u_array.argv[n]))
					return 0;
		return 1;
	default:
		return 0;
	}
}
