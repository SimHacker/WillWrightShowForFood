#include <util.h>
#include <expr.h>
#include <ident.h>

/****************************************************************************
 * File:   expr/expr.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * General operations on expression.
 *
 * Some notes on expressions.
 * As few operators as possible as used since this makes the evaluation and
 * simplification of expressions easier.
 *
 * '-' is mapped to '+' since (a - b) is the same as (a + -b)
 * '-=' is mapped to '+=' since (a -= b) is the same as (a += -b)
 * '>>' is mapped to '<<' since (a >> b) is the same as (a << -b)
 * '>' is mapped to '<=' since (a > b) is the as (!(a <= b))
 * '>=' is mapped to '<' since (a >= b) is the as (!(a < b))
 * '++pre' is mapped to '+=' since (++a) is the same as (a += 1)
 * '--pre' is mapped to '+=' since (--a) is the same as (a += -1)
 */

/*********************************************************************
 * return true if the expression has side effects
 * note: if 'strict' is false functions and operators
 *       are considered to have NO side effects.
 */

int expr_side_effect(register expr *e, int strict)
{
	register int i;

	if (!e)
		return 0;

	switch (e->flags) {
	case e_cast:
		return expr_side_effect(e->u_cast.e,strict);
	case e_func:
		for (i = 0 ; i <e->u_func.argc ; i++)
			if (expr_side_effect(e->u_func.argv[i],strict))
				return 1;
		return strict;
	case e_op:
		return 	e->u_op.op->side_effect ||
			expr_side_effect(op1(e),strict) ||
			expr_side_effect(op2(e),strict) ||
			expr_side_effect(op3(e),strict);
	default:
		return 0;
	}
}

#ifdef DEBUG
/*********************************************************************
 * printing expressions for debugging
 */

void print_expr(FILE *fp, register expr *e)
{
	register int n;

	if (!e) {
		fprintf(fp,"()");
		return;
	}

	switch (e->flags) {
	case e_int:
		fprintf(fp,"%ld",(long)e->u_num);
		break;
	case e_float:
		fprintf(fp,"%g",e->u_num);
		break;
	case e_string:
		fprintf(fp,"\"%s\"",e->u_string);
		break;
	case e_name:
		fprintf(fp,"/%s",e->u_name);
		break;
	case e_bool:
		fprintf(fp,"%s",e->u_bool ? "true" : "false");
		break;
	case e_null:
		fprintf(fp,"null");
		break;
	case e_func:
		print_expr(fp,e->u_func.e);
		fprintf(fp,"(");
		for (n = 0 ; n < e->u_func.argc ; n++) {
			if (n) fprintf(fp,",");
			print_expr(fp,e->u_func.argv[n]);
		}
		fprintf(fp,")");
		break;
	case e_array:
		fprintf(fp,"[");
		for (n = 0 ; n < e->u_array.argc ; n++) {
			if (n)
				fprintf(fp,",");
			print_expr(fp,e->u_array.argv[n]);
		}
		fprintf(fp,"]");
		break;
	case e_id:
		fprintf(fp,"%s",e->u_id->id.nm);
		break;
	case e_op:
		fprintf(fp,"(");
		e->u_op.op->print(e->u_op.op,e,fp);
		fprintf(fp,")");
		break;
	case e_cast:
		fprintf(fp,"(%s)",texpr_str(e->u_cast.type->real,0));
		print_expr(fp,e->u_cast.e);
		break;
	default:
		fprintf(fp,"<error>");
	}
}
#endif
