#include <util.h>
#include <expr.h>
#include <frame.h>
#include <func.h>

/****************************************************************************
 * File:   expr/code.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Generate code for expressions.
 */

/*********************************************************************
 * Generate code to cast expressions
 */

static void expr_cast_code(texpr *to, texpr *from)
{
	if (cmp_texpr(to = to->real,from = from->real) != t_different)
		return;
	switch (to->flags) {
	case t_int:
		switch (from->flags) {
		case t_int:
		case t_any:
			return;
		case t_float:
			oprintf("cvi "); return;
		case t_bool:
			oprintf("{1} {0} ifelse "); return;
		}
		break;
	case t_float:
		switch (from->flags) {
		case t_int:
		case t_float:
		case t_any:
			return;
		case t_bool:
			oprintf("{1} {0} ifelse "); return;
		}
		break;
	case t_bool:
		switch (from->flags) {
		case t_int:
		case t_float:
			oprintf("0 ne "); return;
		case t_bool:
			return;
		case t_any:
			oprintf("null ne "); return;
		case t_null:
			oprintf("pop false "); return;
		case t_name:
		case t_string:
		case t_array:
		case t_dict:
		case t_inst:
			oprintf("null ne "); return;
		}
		break;
	case t_name:
		switch (from->flags) {
		case t_name:
		case t_any:
			return;
		case t_string:
			oprintf("cvn "); 
			return;
		}
		break;
	case t_string:
		switch (from->flags) {
		case t_name:
			oprintf("256 string cvs ");
			return;
		case t_any:
		case t_null:
		case t_string:
			return;
		}
		break;
	case t_null:
		switch (from->flags) {
		case t_null:
			return;
		default:
			oprintf("pop null ");
			return;
		}
		break;
	case t_array:
		switch (from->flags) {
		case t_any:
		case t_null:
		case t_array:
			return;
		}
		break;
	case t_inst:
		switch (from->flags) {
		case t_any:
		case t_dict:
		case t_inst:
		case t_null:
			return;
		}
		break;
	case t_dict:
		switch (from->flags) {
		case t_any:
		case t_dict:
		case t_inst:
		case t_null:
			return;
		}
		break;
	case t_any:
		return;
	}
	report(HERE,296);
}

/*********************************************************************
 * Generate code for expressions.
 *
 * If 'v' is true the expression should evaluate into a value on the stack.
 * 'd' is the current number of intermediate values on the stack.
 */

void expr_code(expr *e, int v, int d, frame out)
{
	int n;

	switch (e->flags) {
	case e_int:
	case e_float:
		if (v) oprintf("%g ",e->u_num);
		return;
	case e_bool:
		if (v) oprintf(e->u_bool ? "true " : "false ");
		return;
	case e_name:
		if (v) oprintf("%L ",e->u_name);
		return;
	case e_null:
		if (v) oprintf("null ");
		return;
	case e_string:
		if (v) oprintf("%S ",e->u_string,namelen(e->u_string));
		return;
	case e_array:
		if (v) {
			oprintf("["); d++;
			for (n = 0 ; n < e->u_array.argc ; n++) {
				if ((n+1) < e->u_array.argc)
					expr_code(e->u_array.argv[n],1,d,
						e->u_array.argv[n+1]->input);
				else
					expr_code(e->u_array.argv[n],1,d,out);
				d += texpr_sizeof(e->u_array.argv[n]->type);
			}
			oprintf("]");
		} else {
			for (n = 0 ; n < e->u_array.argc ; n++)
				if ((n+1) < e->u_array.argc)
					expr_code(e->u_array.argv[n],0,d,
						e->u_array.argv[n+1]->input);
				else
					expr_code(e->u_array.argv[n],0,d,out);
		}
		return;
	case e_cast:
		expr_code(e->u_cast.e,v,d,out);
		if (v && (!(e->u_cast.type->real->flags & t_void)))
			expr_cast_code(e->u_cast.type,e->u_cast.e->type);
		return;
	case e_op:
		(*e->u_op.op->gencode)(e,v,d,out);
		return;
	case e_func:
		for (n = 0 ; n < e->u_func.argc ; n++) {
			if ((n+1) < e->u_func.argc)
				expr_code(e->u_func.argv[n],1,d,
					e->u_func.argv[n+1]->input);
			else if (is_op_expr(e->u_func.e,&op_ptr))
				expr_code(e->u_func.argv[n],1,d,
					op1(e->u_func.e)->input);
			else
				expr_code(e->u_func.argv[n],1,d,out);
			d += texpr_sizeof(e->u_func.argv[n]->type);
		}
		if (is_op_expr(e->u_func.e,&op_ptr)) {
			oprintf("%L ",op2(e->u_func.e)->u_name);
			expr_code(op1(e->u_func.e),1,d + 1,out);
			oprintf("send ");
		} else {
			if (e->u_func.e->u_id->macro)
				oprintf("%s ",e->u_func.e->u_id->macro);
			else
				oprintf("%X ",e->u_func.e->u_id->id.nm);
		}

		if (!v) {
			n = texpr_sizeof(e->type->real);
			while (n-- > 0)
				oprintf("pop ");
		}
		return;
	case e_id:
		switch (e->u_id->storage) {
		case store_local:
			frame_get(e->u_id,out,d,e->input);
			if (!v) {
				n = texpr_sizeof(e->u_id->id.result);
				while (n-- > 0)
					oprintf("pop ");
			}
			break;
		case store_static:
		case store_class:
		case store_global:
			if (v)
				oprintf("%X ",e->u_id->id.nm);
			break;
		}
		return;
	}
}
