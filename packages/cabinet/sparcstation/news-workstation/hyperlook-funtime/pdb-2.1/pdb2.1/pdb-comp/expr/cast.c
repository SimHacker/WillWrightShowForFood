#include <util.h>
#include <expr.h>
#include <struct.h>
#include <class.h>

/****************************************************************************
 * File:   expr/cast.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Cast an constant expression to a new type.
 * An error is given if the cast is impossible.
 */

static expr *expr_cast_constant(register texpr *to, register expr *e, 
					int implicit)
{
	int i;

	switch(to->flags) {
	case t_int:
		/* cast to integer */
		switch (e->flags) {
		case t_int:
			break;
		case t_float:
			e->u_num = (long)e->u_num; 
			break;
		case t_bool:
			e->u_num = e->u_bool; 
			break;
		default:
			report(HERE,170,texpr_str(e->type,0));
		case t_null:
			e->u_num = 0;
		}
		e->flags = t_int;
		e->type = &te_int;
		return e;
	case t_float:
		/* cast to float */
		switch (e->flags) {
		case t_bool:
			e->u_num = e->u_bool; 
			break;
		case t_float:
		case t_int:
			return e;
		default:
			report(HERE,171,texpr_str(e->type,0));
		case t_null:
			e->u_num = 0;
		}
		e->flags = t_int;
		e->type = &te_int;
		return e;
	case t_bool:
		/* cast to boolean */
		switch (e->flags) {
		case t_float:
		case t_int:
			e->u_bool = ((e->u_num == 0) ? 0 : 1);
			break;
		case t_bool:
			return e;
		case t_array:
		case t_name:
		case t_string:
			e->u_bool = 1;
			break;
		default:
			report(HERE,172,texpr_str(e->type,0));
		case t_null:
			e->u_bool = 0;
		}
		e->flags = t_bool;
		e->type = &te_bool;
		return e;
	case t_name:
		/* cast to name */
		switch (e->flags) {
		case t_name:
			return e;
		case t_string:
			e->u_name = e->u_string;
			e->flags = t_name;
			e->type = &te_name;
			return e;
		default:
			report(HERE,173,texpr_str(e->type,0));
			e->flags = t_null;
			e->type = &te_null;
		case t_null:
			return expr_cast(to,e);
		}
	case t_string:
		/* cast to string */
		switch (e->flags) {
		case t_string:
			return e;
		case t_name:
			e->u_string = e->u_name;
			e->flags = t_string;
			e->type = &te_string;
			return e;
		default:
			report(HERE,174,texpr_str(e->type,0));
			e->flags = t_null;
			e->type = &te_null;
		case t_null:
			return expr_cast(to,e);
		}
	case t_dict:
		/* cast to dict */
		switch (e->flags) {
		default:
			report(HERE,175,texpr_str(e->type,0));
			e->flags = t_null;
			e->type = &te_null;
		case t_null:
			return expr_cast(to,e);
		}
	case t_inst:
		/* cast to inst */
		switch (e->flags) {
		default:
			report(HERE,176,texpr_str(e->type,0));
			e->flags = t_null;
			e->type = &te_null;
		case t_null:
			return expr_cast(to,e);
		}
	case t_array:
		/* cast to array */
		switch (e->flags) {
		case t_array:
			for (i = 0 ; i < e->u_array.argc ; i++)
				e->u_array.argv[i] =
					expr_cast_implicit(to->u_ptr,
							e->u_array.argv[i]);
			e->type = to;
			return e;
		default:
			report(HERE,177,texpr_str(e->type,0));
			e->flags = t_null;
			e->type = &te_null;
		case t_null:
			return expr_cast(to,e);
		}
	case t_any:
		e->type = to;
		return e;
	case t_tdef:
		if ((to->real->flags & t_any) && implicit) {
			char buf[64];
			if (e->flags == t_null)
				return expr_cast(to,e);
			strcpy(buf,texpr_str(e->type,0));
			report(HERE,178,buf,texpr_str(e->type,0));
		}
		return expr_cast_constant(to->real,e,0);
	case t_struct:
		report(HERE,183,to->real->u_struct);
		e->flags = t_null;
		e->type = &te_null;
		return e;
	case t_class:
		report(HERE,184,to->real->u_class);
		e->flags = t_null;
		e->type = &te_null;
		return e;
	}
	report(HERE,295);
	return e;
}

/*********************************************************************
 * Check if a cast is valid.
 * return values:
 *	0	-- wrong
 *	1	-- allowed, implicit cast will do.
 *	2	-- allowed, but explicit cast needed.
 */

static int valid_cast(register texpr *to, register texpr *from)
{
	int i;
	class *c1, *c2;
	structure *s1, *s2;

	if (from->flags & t_any) {
		switch (to->flags) {
		case t_struct: return 0;	/* wrong */
		case t_class: return 0;		/* wrong */
		case t_any: return 1;		/* ok */
		default: return 2;		/* possible */
		}
	}

	switch (to->flags) {
	case t_int:
	case t_float:
		return (from->flags & (t_int|t_float|t_bool)) ? 1 : 0;
	case t_bool:
		return (from->flags & 
			(t_int|t_float|t_bool|t_name|t_string|
			 t_null|t_array|t_dict|t_inst)) ? 1 : 0;
	case t_string:
		return (from->flags &
			(t_name|t_string|t_null)) ? 1 : 0;
	case t_name:
		return (from->flags &
			(t_name|t_string|t_null)) ? 1 : 0;
	case t_dict:
		switch (from->flags) {
		case t_dict:
			s1 = find_struct(from->u_dict);
			s2 = find_struct(to->u_dict);
			if ((s1 && (s1->nr == 0)) || (s2 && (s2->nr == 0)))
				return 1;
			return 2;
		case t_inst:
			c1 = find_class(from->u_inst);
			s2 = find_struct(to->u_dict);
			if (c1 && s2 && (s2 == c1->superstruct))
				return 1;
			if (s2 && (s2->nr == 0))
				return 1;
			return 2;
		case t_null: return 1;
		default: return 0;
		}
	case t_inst:
		switch (from->flags) {
		case t_inst:
			if ((c1 = find_class(from->u_inst)) &&
			    (c2 = find_class(to->u_inst))) {
				for (i = 0 ; i < c1->nrparents ; i++)
					if (c1->parent[i] == c2)
						return 1;
				if (c1->superstruct && 
				    (c1->superstruct == c2->superstruct))
					return 1;
			}
		case t_dict:
			return 2;
		case t_null: return 1;
		default: return 0;
		}
	case t_array:
		switch (from->flags) {
		case t_array: return 2;
		case t_null: return 1;
		default: return 0;
		}
	case t_any:
		return (from->flags & (t_struct|t_class)) ? 0 : 1;
	case t_struct:
	case t_class:
	default:
		return 0;
	}
}

/*********************************************************************
 * Return an expression which is used to replace an expression in case
 * of an invalid cast.
 */

static expr *expr_cast_default(register texpr *to, register expr *e)
{
	del_expr(e);
	switch (to->real->flags) {
	case t_int:
	case t_float:
		return expr_num(to->real,0);
	case t_bool:
		return expr_bool(0);
	default:
		return expr_error();
	}
}

/*********************************************************************
 * Implicit cast
 * Give an error if the cast is invalid or when an explicit cast is
 * needed.
 */

expr *expr_cast_implicit(register texpr *to, register expr *e)
{
	char buf[128];

	if (match_texpr(to,e->type) != t_different) {
		e->type = to;
		return e;
	}

	/* try conversion if it is a constant expression */
	if (is_const_expr(e)) {
		e =  expr_cast_constant(to,e,1);
		e->type = to;
		return e;
	}

	/* cast of string/dict/array/inst to boolean is allowed */
	if ((to->real->flags & t_bool) &&
	    (e->type->real->flags & (t_string|t_array|t_dict|t_inst)))
		return expr_cast(to,e);

	switch (valid_cast(to,e->type)) {
	case 1:
		break;
	case 0:
		strcpy(buf,texpr_str(e->type,0));
		report(HERE,179,buf,texpr_str(to,0));
		if (valid_cast(to->real,e->type->real) == 0) 
			return expr_cast_default(to,e);
		break;
	default:
		strcpy(buf,texpr_str(e->type,0));
		report(HERE,178,buf,texpr_str(to,0));
		if (valid_cast(to->real,e->type->real) == 0)
			return expr_cast_default(to,e);
		break;
	}

	return expr_cast(to,e);
}

/*********************************************************************
 * Implicit cast by argument passing.
 */

expr *expr_cast_argument(register texpr *to, register expr *e)
{
	char buf[128];

	if (match_texpr(to,e->type) != t_different)
		return e;
	if (is_const_expr(e)) {
		e = expr_cast_constant(to,e,1);
		e->type = to;
		return e;
	}
	
	/* first check if the cast is valid */
	switch (valid_cast(to,e->type)) {
	case 1:
		break;
	case 0:
		strcpy(buf,texpr_str(e->type,0));
		report(HERE,180,buf,texpr_str(to,0));
		if (valid_cast(to->real,e->type->real) == 0) 
			return expr_cast_default(to,e);
		break;
	default:
		strcpy(buf,texpr_str(e->type,0));
		report(HERE,181,buf,texpr_str(to,0));
		if (valid_cast(to->real,e->type->real) == 0)
			return expr_cast_default(to,e);
		break;
	}
	return expr_cast(to,e);
}

/*********************************************************************
 * Explicit cast. Almost always allowed since it is the
 * responsibility of the user to make sure that it is correct.
 */

expr *expr_cast_explicit(register texpr *to, register expr *e)
{
	char buf[128];

	/* never allow a cast to void */
	if (to->real->flags & t_void) {
		report(HERE,182);
		return e;
	}

	if (match_texpr(to,e->type) != t_different) {
		e->type = to;
		return e;
	}

	if (to->real->flags & t_struct) {
		report(HERE,183,to->real->u_struct);
		return e;
	}

	if (to->real->flags & t_class) {
		report(HERE,184,to->real->u_class);
		return e;
	}

	if ((to->real->flags|e->type->real->flags) == (t_string|t_array)) {
		e->type = to;
		return e;
	}

	/* try conversion if it is a constant expression */
	if (is_const_expr(e)) {
		e = expr_cast_constant(to->real,e,0);
		e->type = to;
		return e;
	}

	switch (valid_cast(to->real,e->type->real)) {
	case 2:
	case 1:
		return expr_cast(to,e);
	default:
		strcpy(buf,texpr_str(e->type,0));
		report(HERE,185,buf,texpr_str(to,0));
		return expr_cast_default(to,e);
	}
}

