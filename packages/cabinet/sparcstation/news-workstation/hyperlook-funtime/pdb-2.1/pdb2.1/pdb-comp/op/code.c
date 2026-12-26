#include <util.h>
#include <expr.h>
#include <struct.h>
#include <func.h>

/****************************************************************************
 * File:   op/code.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Generated code for operators.
 */

#define gencode(nm)     \
	gencode_##nm(register expr *e, int v, int d, frame out)

/****************************************************************************
 * Generic code generation. The appropriate PS operator is stored
 * in the operator defintion.
 */

void gencode(uop)
{
	expr_code(op1(e),v,d,out);
	if (v)
		oprintf("%s ",e->u_op.op->ps);
}

void gencode(binop)
{
	expr_code(op1(e),v,d,op2(e)->input);
	if (v) {
		expr_code(op2(e),1,d+1,out);
		oprintf("%s ",e->u_op.op->ps);
	} else
		expr_code(op2(e),0,d,out);
}

/****************************************************************************
 * Arithmetic
 */

void gencode(add)
{
	expr_code(op1(e),v,d,op2(e)->input);
	if (v) {
		if (is_op_expr(op2(e),&op_neg)) {
			/* a + -b --> a - b */
			expr_code(op1(op2(e)),1,d+1,out);
			oprintf("sub ");
		} else {
			expr_code(op2(e),1,d+1,out);
			oprintf("add ");
		}
	} else
		expr_code(op2(e),0,d,out);
}

/****************************************************************************
 * Boolean
 */

void gencode(and)
{
	frame f = or(op2(e)->input,out);

	/* if e1 is false then don't evalue e2 */
	/* CODE: e1 {e2} {false} ifelse */
	expr_code(op1(e),1,d,f);
	oprintf("{");
	expr_code(op2(e),v,d,out);
	oprintf("}{");
	frame_set(out,d,f);
	if (v) oprintf("false");
	oprintf("} ifelse ");
}

void gencode(or)
{
	frame f = or(op2(e)->input,out);

	/* if e1 is true then don't evalue e2 */
	/* CODE: e1 {true} {e2} ifelse */
	expr_code(op1(e),1,d,f);
	oprintf("{");
	frame_set(out,d,f);
	if (v) oprintf("true");
	oprintf("}{");
	expr_code(op2(e),v,d,out);
	oprintf("} ifelse ");
}

/****************************************************************************
 * Comma operator
 */

void gencode(comma)
{
	expr_code(op1(e),0,d,op2(e)->input);
	expr_code(op2(e),v,d,out);
}

/****************************************************************************
 * Access operators
 */

void gencode(dot)
{
	structure *s;
	int n, off;

	expr_code(op1(e),v,d,out);
	if (v) {
		/* Not all values are used, pop the rest */
		s = find_struct(op1(e)->type->real->u_struct);
		off = find_field_offset(s,op2(e)->u_name);
		for (n = s->nr - (off + 1) ; n-- > 0 ; )
			oprintf("pop ");
		if (off) {
			oprintf("%d 1 roll ",off+1);
			while (off-- > 0)
				oprintf("pop ");
		}
	} else {
		/* pop the lot */
		s = find_struct(op1(e)->type->real->u_struct);
		for (n = s->nr ; n-- > 0 ; )
			oprintf("pop ");
	}
}

/****************************************************************************
 * ?: operator
 */

void gencode(cond)
{
	frame f = or(op2(e)->input,op3(e)->input);

	/* CODE: e1 {e2} {e3} ifelse */
	expr_code(op1(e),1,d,f);
	oprintf("{");
	frame_set(op2(e)->input,d,f);
	expr_code(op2(e),v,d,out);
	oprintf("}{");
	frame_set(op3(e)->input,d,f);
	expr_code(op3(e),v,d,out);
	oprintf("} ifelse ");
}

/****************************************************************************
 * Assignment operators
 */

void gencode(assign)
{
	int n;
	frame f;

	if (is_op_expr(op1(e),&op_index) || is_op_expr(op1(e),&op_ptr)) {
		expr_code(op1(op1(e)),1,d,op2(op1(e))->input);
		expr_code(op2(op1(e)),1,d+1,op2(e)->input);
		expr_code(op2(e),1,d+2,out);
		if (v) oprintf("dup 4 1 roll ");
		oprintf("put ");
		return;
	} 

	switch (op1(e)->u_id->storage) {
	case store_local:
		f = frame_sub(op1(e)->u_id,out);
		expr_code(op2(e),1,d,f);
		n = texpr_sizeof(op1(e)->u_id->id.type->real);
		if (v) {
			oprintf("%d copy ",n);
			n += n;
		} 
		frame_put(op1(e)->u_id,out,d+n,f);
		break;
	case store_static:
	case store_class:
	case store_global:
		if (v) {
			expr_code(op2(e),1,d,out);
			oprintf("%L 1 index ",op1(e)->u_id->id.nm);
		} else {
			oprintf("%L ",op1(e)->u_id->id.nm);
			expr_code(op2(e),1,d+1,out);
		}
		if (op1(e)->u_id->storage == store_class)
			oprintf("promote ");
		else
			oprintf("store ");
		break;
	}
}


static void gencode_pre_op(expr *e, char *plus, int v, int d, frame out)
{
	if (is_op_expr(op1(e),&op_index) || is_op_expr(op1(e),&op_ptr)) {
		/* array|struct key 2 copy get expr op put */
		/* array|struct key 2 copy get expr op dup 4 1 roll put */
		expr_code(op1(op1(e)),1,d,op2(op1(e))->input);
		expr_code(op2(op1(e)),1,d+1,op2(e) ? op2(e)->input : out);
		oprintf("2 copy get ");
		expr_code(op2(e),1,d+3,out);
		oprintf("%s ",plus);
		if (v) oprintf("dup 4 1 roll ");
		oprintf("put ");
		return;
	}
	switch (op1(e)->u_id->storage) {
	case store_local:
		frame_get(op1(e)->u_id,op2(e)->input,d,e->input);
		if (v) {
			frame f = frame_sub(op1(e)->u_id,out);
			expr_code(op2(e),1,d+1,f);
			oprintf("%s ",plus);
			if (in(out,op1(e)->u_id->offset)) {
				oprintf("dup ");
				frame_put(op1(e)->u_id,out,d+2,f);
			}
		} else {
			if (in(out,op1(e)->u_id->offset)) {
				frame f = frame_sub(op1(e)->u_id,out);
				expr_code(op2(e),1,d+1,f);
				oprintf("%s ",plus);
				frame_put(op1(e)->u_id,out,d+1,f);
			} else {
				oprintf("pop ");
				expr_code(op2(e),0,d,out);
			}
		}
		return;
	case store_static:
	case store_global:
	case store_class:
		if (v) {
			/* id expr op /id 1 index store */
			oprintf("%X ",op1(e)->u_id->id.nm);
			expr_code(op2(e),1,d+1,out);
			oprintf("%s %L 1 index ",plus,op1(e)->u_id->id.nm);
		} else {
			/* /id id expr op store */
			oprintf("%L %X ",op1(e)->u_id->id.nm,op1(e)->u_id->id.nm);
			expr_code(op2(e),1,d+2,out);
			oprintf("%s ",plus);
		}
		if (op1(e)->u_id->storage == store_class)
			oprintf("promote ");
		else
			oprintf("store ");
		return;
	}
}

void gencode(assign_op)
{
	gencode_pre_op(e,e->u_op.op->ps,v,d,out);
}

void gencode(assign_mul)
{
	if ((op1(e)->type->real->flags == t_int) &&
	    (op2(e)->type->real->flags == t_float))
		gencode_pre_op(e,"mul cvi",v,d,out);
	else
		gencode_pre_op(e,"mul",v,d,out);
}

void gencode(assign_div)
{
	if (op1(e)->type->real->flags == t_int)
		gencode_pre_op(e,"div cvi",v,d,out);
	else
		gencode_pre_op(e,"div",v,d,out);
}

static void gencode_post_op(expr *e, char *plus, int v, int d, frame out)
{
	frame f;

	/* note: generate code for  'post--' ,'post++' */

	if (is_op_expr(op1(e),&op_index) || is_op_expr(op1(e),&op_ptr)) {
		/* array|struct key 2 copy get 1 add|sub put */
		/* array|struct key 2 copy get dup 4 1 roll 1 add|sub put */
		expr_code(op1(op1(e)),1,d,op2(op1(e))->input);
		expr_code(op2(op1(e)),1,d+1,out);
		oprintf("2 copy get ");
		if (v) oprintf("dup 4 1 roll ");
		oprintf("1 %s put ",plus);
		return;
	}
	switch (op1(e)->u_id->storage) {
	case store_local:
		f = frame_sub(op1(e)->u_id,e->input);
		frame_get(op1(e)->u_id,f,d,e->input);
		if (in(out,op1(e)->u_id->offset)) {
			if (v) {
				oprintf("dup 1 %s ",plus);
				frame_put(op1(e)->u_id,out,d+2,f);
			} else
				frame_put(op1(e)->u_id,out,d+1,f);
		} 
		return;
	case store_static:
	case store_global:
	case store_class:
		if (v) {
			/* id dup /id exch 1 sub|add store */
			oprintf("%X dup %L exch 1 %s ",
				op1(e)->u_id->id.nm,
				op1(e)->u_id->id.nm,plus);
		} else {
			/* /id id 1 sub|add store */
			oprintf("%L %X 1 %s ",
				op1(e)->u_id->id.nm,
				op1(e)->u_id->id.nm,plus);
		}
		if (op1(e)->u_id->storage == store_class)
			oprintf("promote ");
		else
			oprintf("store ");
		return;
	}
}

void gencode(post_inc)
{
	gencode_post_op(e,"add",v,d,out);
}

void gencode(post_dec)
{
	gencode_post_op(e,"sub",v,d,out);
}

