#ifndef _op_
#define _op_

/****************************************************************************
 * File:   incl/op.h
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * PostScript operator declarations.
 */

enum {
	p_pop	= 256,
	p_index,
	p_copy,
	p_roll,
	p_dup,
	p_exch,

	p_true,
	p_false,

	p_ifelse,
	p_if,

	p_exit,
	p_cvx,
	p_exec,

	p_not,
	p_ge,
	p_gt,
	p_lt,
	p_le,
	p_eq,
	p_ne,

	p_neg,
	p_add,
	p_sub,
	p_mul,
	p_div,
	p_idiv,
	p_cvi,
	p_max,
	p_min,

	p_array_close,
	p_xarray_close,
	p_array,
	p_string,
	p_type,

	p_def,
	p_for,
	p_repeat

};

#define OP(op)		ps_op(#op, p_##op)
#define ps_pop()	OP(pop)
#define ps_roll()	OP(roll)
#define ps_index()	OP(index)
#define ps_copy()	OP(copy)
#define ps_roll()	OP(roll)
#define ps_dup()	OP(dup)
#define ps_exch()	OP(exch)
#define ps_true()	OP(true)
#define ps_false()	OP(false)
#define ps_ifelse()	OP(ifelse)
#define ps_if()		OP(if)
#define ps_exit()	OP(exit)
#define ps_cvx()	OP(cvx)
#define ps_exec()	OP(exec)
#define ps_not()	OP(not)
#define ps_ge()		OP(ge)
#define ps_gt()		OP(gt)
#define ps_lt()		OP(lt)
#define ps_le()		OP(le)
#define ps_eq()		OP(eq)
#define ps_ne()		OP(ne)
#define ps_neg()	OP(neg)
#define ps_add()	OP(add)
#define ps_sub()	OP(sub)
#define ps_mul()	OP(mul)
#define ps_div()	OP(div)
#define ps_idiv()	OP(idiv)
#define ps_cvi()	OP(cvi)
#define ps_max()	OP(max)
#define ps_min()	OP(min)
#define ps_array_close()	ps_op("]",p_array_close)
#define ps_array()	OP(array)
#define ps_string()	OP(string)
#define ps_type()	OP(type)
#define ps_def()	OP(def)
#define ps_for()	OP(for)
#define ps_repeat()	OP(repeat)

#endif
