#include <util.h>
#include <expr.h>

/****************************************************************************
 * File:   op/flow.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Compute the data flow for a operators
 */

#define flow(op)	\
	flow_ ## op (register expr *e, register frame f)

/****************************************************************************
 * Generic data flow
 */

frame flow(uop)
{
	return expr_flow(op1(e),f);
}

frame flow(binop)
{
	return expr_flow(op1(e),expr_flow(op2(e),f));
}

frame flow(cond)
{
	return expr_flow(op1(e),or(expr_flow(op2(e),f),expr_flow(op3(e),f)));
}

frame flow(and)
{
	return expr_flow(op1(e),or(expr_flow(op2(e),f),f));
}

frame flow(or)
{
	return expr_flow(op1(e),or(expr_flow(op2(e),f),f));
}

/****************************************************************************
 * Assignments
 */

frame flow(assign)
{
	if (op1(e)->flags & e_id) {
		if (op1(e)->u_id->storage == store_local)
			f = frame_sub(op1(e)->u_id,f);
		return expr_flow(op2(e),f);
	} else
		return expr_flow(op1(e),expr_flow(op2(e),f));
}

frame flow(assign_op)
{
	if (op1(e)->flags & e_id) {
		if (op1(e)->u_id->storage == store_local) {
			f = frame_sub(op1(e)->u_id,f);
			f = expr_flow(op2(e),f);
			return frame_add(op1(e)->u_id,f);
		} else
			return expr_flow(op2(e),f);
	} else
		return expr_flow(op1(e),expr_flow(op2(e),f));
}

frame flow(post_op)
{
	if (op1(e)->flags & e_id) {
		if (op1(e)->u_id->storage == store_local)
			f = frame_add(op1(e)->u_id,f);
		return f;
	} else
		return expr_flow(op1(e),f);
}
