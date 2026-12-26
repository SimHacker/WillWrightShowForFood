#include <util.h>
#include <expr.h>

/****************************************************************************
 * File:   expr/del.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Delete expressions
 */

/*********************************************************************
 * Deleting expression data (everything but the operator arguments)
 * Used frequently when re-writing expressions.
 */

void del_expr_data(register expr *e)
{
	register int n;

	if (!e)
		return;

	switch (e->flags) {
	case e_func:
		del_expr(e->u_func.e);
		for (n = 0 ; n < e->u_func.argc ; n++)
			del_expr(e->u_func.argv[n]);
		DELETE(e->u_func.argv);
		break;
	case e_array:
		for (n = 0 ; n < e->u_array.argc ; n++)
			del_expr(e->u_array.argv[n]);
		DELETE(e->u_array.argv);
		break;
	case e_cast:
		del_expr(e->u_cast.e);
		break;
	}
	DELETE(e);
}

/*********************************************************************
 * Delete a complete expression
 */

void del_expr(register expr *e)
{
	register int n;

	if (!e)
		return;

	switch (e->flags) {
	case e_op:
		del_expr(op1(e));
		del_expr(op2(e));
		del_expr(op3(e));
		break;
	case e_array:
		for (n = 0 ; n < e->u_array.argc ; n++)
			del_expr(e->u_array.argv[n]);
		DELETE(e->u_array.argv);
		break;
	case e_func:
		del_expr(e->u_func.e);
		for (n = 0 ; n < e->u_func.argc ; n++)
			del_expr(e->u_func.argv[n]);
		DELETE(e->u_func.argv);
		break;
	case e_cast:
		del_expr(e->u_cast.e);
		break;
	}
	DELETE(e);
}
