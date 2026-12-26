#ifndef _expr_
#define _expr_

/****************************************************************************
 * File:   incl/expr.h
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * A data structure for expressions.
 */

#include <texpr.h>
#include <ident.h>
#include <frame.h>

#define u_op		u.uop
#define u_cast		u.ucast
#define u_array		u.uarray
#define u_num		u.unum
#define u_bool		u.ubool
#define u_string	u.ustring
#define u_name		u.uname
#define u_id		u.uid
#define u_func		u.ufunc

enum {
	e_int		= t_int,		/* integer */
	e_float		= t_float,		/* real */
	e_bool		= t_bool,		/* boolean */
	e_name		= t_name,		/* name */
	e_string	= t_string,		/* string */
	e_null		= t_null,		/* null */
	e_array		= t_ptr,		/* array */

	e_number	= e_int|e_float,
	e_const		= e_number|e_bool|e_name|e_string|e_null|e_array,

	e_func		= 0040000,		/* function */
	e_op		= 0100000,		/* operator (not a type) */
	e_id		= 0200000,		/* identifer (not a type) */
	e_cast		= 0400000		/* cast (not a type) */
};
typedef struct expr expr;

struct expr {
	int		flags;
	texpr		*type;
	frame		input;
	union {
		struct {
			struct operator	*op;
			expr		*argv[3];
		} uop;
		struct {
			expr		*e;
			int		argc;
			expr		**argv;
		} ufunc;
		struct {
			texpr		*type;
			expr		*e;
		} ucast;
		struct {
			int		argc;
			expr		**argv;
		} uarray;
		double		unum;
		int		ubool;
		name		*ustring;
		name		*uname;
		identifier	*uid;
	} u;
};


#define is_num_expr(e)		((e)->flags & e_number)
#define is_bool_expr(e)		((e)->flags & e_bool)
#define is_array_expr(e)	((e)->flags & e_array)
#define is_string_expr(e)	((e)->flags & e_string)
#define is_const_expr(e)	((e)->flags & e_const)
#define is_op_expr(e,o)         (((e)->flags == e_op) && ((e)->u_op.op == (o)))

#define cmp_num_expr(e,n)	(is_num_expr(e) && ((e)->u_num == (n)))
#define cmp_bool_expr(e,n)	(is_bool_expr(e) && ((e)->u_bool == (n)))

#define op1(e)	((e)->u_op.argv[0])
#define op2(e)	((e)->u_op.argv[1])
#define op3(e)	((e)->u_op.argv[2])

#include <op.h>

#define expr_op1(op,e1)		((*(op)->create)(op,e1,0,0))
#define expr_op2(op,e1,e2)	((*(op)->create)(op,e1,e2,0))
#define expr_op3(op,e1,e2,e3)	((*(op)->create)(op,e1,e2,e3))

#define expr_add(e1,e2)		expr_op2(&op_add,e1,e2)
#define expr_sub(e1,e2)		expr_op2(&op_add,e1,expr_neg(e2))
#define expr_div(e1,e2)		expr_op2(&op_div,e1,e2)
#define expr_mul(e1,e2)		expr_op2(&op_mul,e1,e2)
#define expr_mod(e1,e2)		expr_op2(&op_mod,e1,e2)
#define expr_neg(e1)		expr_op1(&op_neg,e1)

#define expr_bitor(e1,e2)	expr_op2(&op_bitor,e1,e2)
#define expr_bitand(e1,e2)	expr_op2(&op_bitand,e1,e2)
#define expr_bitxor(e1,e2)	expr_op2(&op_bitxor,e1,e2)
#define expr_lshift(e1,e2)	expr_op2(&op_lshift,e1,e2)
#define expr_rshift(e1,e2)	expr_op2(&op_lshift,e1,expr_neg(e2))
#define expr_bitnot(e1)		expr_op1(&op_bitnot,e1)

#define expr_and(e1,e2)		expr_op2(&op_and,e1,e2)
#define expr_or(e1,e2)		expr_op2(&op_or,e1,e2)
#define expr_not(e1)		expr_op1(&op_not,e1)
#define expr_le(e1,e2)		expr_op2(&op_le,e1,e2)
#define expr_lt(e1,e2)		expr_op2(&op_lt,e1,e2)
#define expr_ge(e1,e2)		expr_not(expr_lt(e1,e2))
#define expr_gt(e1,e2)		expr_not(expr_le(e1,e2))
#define expr_eq(e1,e2)		expr_op2(&op_eq,e1,e2)
#define expr_ne(e1,e2)		expr_not(expr_eq(e1,e2))

#define expr_pre_dec(e1)	expr_assign_add(e1,expr_int(-1))
#define expr_pre_inc(e1)	expr_assign_add(e1,expr_int(1))
#define expr_post_dec(e1)	expr_op1(&op_post_dec,e1)
#define expr_post_inc(e1)	expr_op1(&op_post_inc,e1)
#define expr_cond(e1,e2,e3)	expr_op3(&op_cond,e1,e2,e3)
#define expr_index(e1,e2)	expr_op2(&op_index,e1,e2)
#define expr_ptr(e1,e2)		expr_op2(&op_ptr,e1,e2)
#define expr_dot(e1,e2)		expr_op2(&op_dot,e1,e2)
#define expr_comma(e1,e2)	expr_op2(&op_comma,e1,e2)

#define expr_assign(e1,e2)	expr_op2(&op_assign,e1,e2)
#define expr_assign_add(e1,e2)	expr_op2(&op_assign_add,e1,e2)
#define expr_assign_sub(e1,e2)	expr_assign_add(e1,expr_neg(e2))
#define expr_assign_mul(e1,e2)	expr_op2(&op_assign_mul,e1,e2)
#define expr_assign_div(e1,e2)	expr_op2(&op_assign_div,e1,e2)
#define expr_assign_mod(e1,e2)	expr_op2(&op_assign_mod,e1,e2)
#define expr_assign_lshift(e1,e2)	expr_op2(&op_assign_lshift,e1,e2)
#define expr_assign_rshift(e1,e2)	expr_op2(&op_assign_lshift,e1,expr_neg(e2))
#define expr_assign_and(e1,e2)	expr_op2(&op_assign_and,e1,e2)
#define expr_assign_xor(e1,e2)	expr_op2(&op_assign_xor,e1,e2)
#define expr_assign_or(e1,e2)	expr_op2(&op_assign_or,e1,e2)

#define expr_int(val)		expr_num(&te_int,val)
#define expr_char(val)		expr_num(&te_char,val)
#define expr_float(val)		expr_num(&te_float,val)

#define expr_error()		expr_null()

extern expr *expr_id(identifier *id);
extern expr *expr_null();
extern expr *expr_string(name *str);
extern expr *expr_name(name *nm);
extern expr *expr_bool(int val);
extern expr *expr_num(texpr *t, double val);
extern expr *expr_func(expr *e, int argc, expr **argv);
extern expr *expr_array(int argc, expr **argv);
extern expr *expr_cast(texpr *t, expr *e1);
extern expr *expr_cast_explicit(texpr *t, expr *e);
extern expr *expr_cast_implicit(texpr *t, expr *e);
extern expr *expr_cast_argument(texpr *t, expr *e);
extern expr *expr_new(ident id, int argc, expr **argv);
extern expr *expr_classof(expr *);
extern expr *expr_classof_texpr(texpr *);
extern expr *expr_sizeof(expr *);
extern expr *expr_sizeof_texpr(texpr *);

struct stat;

extern void del_expr(expr *e);
extern void del_expr_data(expr *e);

extern int expr_side_effect(expr *e, int strict);
extern int identical_expr(expr *e1, expr *e2);
extern expr *expr_to_void0(expr *e);
extern expr *expr_to_void(expr *e);

extern frame expr_flow(expr *e, frame f);
extern void expr_code(expr *e, int v, int d, frame out);
extern expr *expr_copy(expr *e);
extern int expr_cost(expr *e);
extern int expr_depend(expr *e, struct stat *s);
extern id_usage expr_use(expr *e, identifier *id);

#ifdef DEBUG
extern void print_expr(FILE *fp, expr *e);
#endif

/* _expr_ */
#endif
