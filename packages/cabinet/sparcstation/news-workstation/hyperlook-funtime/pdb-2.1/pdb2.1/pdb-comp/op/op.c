#include <util.h>
#include <expr.h>

/*********************************************************************
 * File:   op/op.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Operator definitions.
 *
 * In this file each operator is defined as a structure. This the 'class'
 * of the operator. The fields of the structure (incl/op.h) are the
 * methods of the class.
 */

/* create a new operator expression */
extern expr *create_num(operator *,expr *,expr *,expr *);
extern expr *create_div(operator *,expr *,expr *,expr *);
extern expr *create_unum(operator *,expr *,expr *,expr *);
extern expr *create_int(operator *,expr *,expr *,expr *);
extern expr *create_uint(operator *,expr *,expr *,expr *);
extern expr *create_bool(operator *,expr *,expr *,expr *);
extern expr *create_ubool(operator *,expr *,expr *,expr *);
extern expr *create_cmp(operator *,expr *,expr *,expr *);
extern expr *create_eq(operator *,expr *,expr *,expr *);
extern expr *create_cond(operator *,expr *,expr *,expr *);
extern expr *create_comma(operator *,expr *,expr *,expr *);
extern expr *create_index(operator *,expr *,expr *,expr *);
extern expr *create_ptr(operator *,expr *,expr *,expr *);
extern expr *create_dot(operator *,expr *,expr *,expr *);
extern expr *create_inc(operator *,expr *,expr *,expr *);
extern expr *create_assign(operator *,expr *,expr *,expr *);
extern expr *create_assign_add(operator *,expr *,expr *,expr *);
extern expr *create_assign_mul(operator *,expr *,expr *,expr *);
extern expr *create_assign_div(operator *,expr *,expr *,expr *);
extern expr *create_assign_mod(operator *,expr *,expr *,expr *);
extern expr *create_assign_lshift(operator *,expr *,expr *,expr *);
extern expr *create_assign_and(operator *,expr *,expr *,expr *);
extern expr *create_assign_xor(operator *,expr *,expr *,expr *);
extern expr *create_assign_or(operator *,expr *,expr *,expr *);

/* evaluate the operator expression */
extern expr *eval_add(operator *, expr *, expr *, expr *);
extern expr *eval_mul(operator *, expr *, expr *, expr *);
extern expr *eval_div(operator *, expr *, expr *, expr *);
extern expr *eval_mod(operator *, expr *, expr *, expr *);
extern expr *eval_neg(operator *, expr *, expr *, expr *);
extern expr *eval_bitor(operator *, expr *, expr *, expr *);
extern expr *eval_bitand(operator *, expr *, expr *, expr *);
extern expr *eval_bitxor(operator *, expr *, expr *, expr *);
extern expr *eval_lshift(operator *, expr *, expr *, expr *);
extern expr *eval_bitnot(operator *, expr *, expr *, expr *);
extern expr *eval_and(operator *, expr *, expr *, expr *);
extern expr *eval_or(operator *, expr *, expr *, expr *);
extern expr *eval_not(operator *, expr *, expr *, expr *);
extern expr *eval_le(operator *, expr *, expr *, expr *);
extern expr *eval_lt(operator *, expr *, expr *, expr *);
extern expr *eval_eq(operator *, expr *, expr *, expr *);
extern expr *eval_cond(operator *, expr *, expr *, expr *);
extern expr *eval_index(operator *, expr *, expr *, expr *);
extern expr *eval_assign(operator *, expr *, expr *, expr *);
extern expr *eval_assign_add(operator *, expr *, expr *, expr *);
extern expr *eval_assign_mul(operator *, expr *, expr *, expr *);
extern expr *eval_assign_div(operator *, expr *, expr *, expr *);
extern expr *eval_assign_mod(operator *, expr *, expr *, expr *);
extern expr *eval_assign_lshift(operator *, expr *, expr *, expr *);
extern expr *eval_assign_and(operator *, expr *, expr *, expr *);
extern expr *eval_assign_xor(operator *, expr *, expr *, expr *);
extern expr *eval_assign_or(operator *, expr *, expr *, expr *);

/* cast the operator expression to void */
extern expr *to_void_uop(expr *);
extern expr *to_void_binop(expr *);
extern expr *to_void_cond(expr *);
extern expr *to_void_inc(expr *);
extern expr *to_void_dec(expr *);

/* generate code for the operator expression */
extern void gencode_uop(expr *,int,int,frame);
extern void gencode_binop(expr *,int,int,frame);
extern void gencode_add(expr *,int,int,frame);
extern void gencode_and(expr *,int,int,frame);
extern void gencode_or(expr *,int,int,frame);
extern void gencode_comma(expr *,int,int,frame);
extern void gencode_cond(expr *,int,int,frame);
extern void gencode_dot(expr *,int,int,frame);
extern void gencode_post_dec(expr *,int,int,frame);
extern void gencode_post_inc(expr *,int,int,frame);
extern void gencode_assign(expr *,int,int,frame);
extern void gencode_assign_op(expr *,int,int,frame);
extern void gencode_assign_mul(expr *,int,int,frame);
extern void gencode_assign_div(expr *,int,int,frame);
 
/* compute data flow for the operator expression */
extern frame flow_uop(expr *, frame);
extern frame flow_binop(expr *, frame);
extern frame flow_cond(expr *, frame);
extern frame flow_assign(expr *, frame);
extern frame flow_assign_op(expr *, frame);
extern frame flow_post_op(expr *, frame);
extern frame flow_and(expr *, frame);
extern frame flow_or(expr *, frame);

#ifdef DEBUG
extern void print_infix(operator *, expr *, FILE *);
extern void print_prefix(operator *, expr *, FILE *);
extern void print_postfix(operator *, expr *, FILE *);
extern void print_cond(operator *, expr *, FILE *);
extern void print_index(operator *, expr *, FILE *);
#define PRINT(m)	print_##m,
#else
#define PRINT(m)
#endif

/*********************************************************************
 * operator definitions
 */

operator op_add = {
	"+",		0,
	create_num,	eval_add,		to_void_binop,
	"add",		gencode_add,		flow_binop,
	PRINT(infix)
};
/* sub(a,b) == add(a,-b) */
operator op_mul = {
	"*",		0,
	create_num, 	eval_mul,		to_void_binop,
	"mul",		gencode_binop,		flow_binop,
	PRINT(infix)
};
operator op_div = {
	"/",		0,
	create_div,	eval_div,		to_void_binop,
	"div",		gencode_binop,		flow_binop,
	PRINT(infix)
};
operator op_mod = {
	"%",		0,
	create_int,	eval_mod,		to_void_binop,
	"mod",		gencode_binop,		flow_binop,
	PRINT(infix)
};
operator op_neg = {
	"-",		0,
	create_unum,	eval_neg,		to_void_uop,
	"neg",		gencode_uop,		flow_uop,
	PRINT(prefix)
};

operator op_bitor = {
	"|",		0,
	create_int,	eval_bitor,		to_void_binop,
	"or",		gencode_binop,		flow_binop,
	PRINT(infix)
};
operator op_bitand = {
	"&",		0,
	create_int,	eval_bitand,		to_void_binop,
	"and",		gencode_binop,		flow_binop,
	PRINT(infix)
};
operator op_bitxor = {
	"^",		0,
	create_int,	eval_bitxor,		to_void_binop,
	"xor",		gencode_binop,		flow_binop,
	PRINT(infix)
};
operator op_lshift = {
	"<<",		0,
	create_int,	eval_lshift,		to_void_binop,
	"bitshift",	gencode_binop,		flow_binop,
	PRINT(infix)
};
/* rshift(a,b) == lshift(a,-b) */
operator op_bitnot = {
	"~",		0,
	create_uint,	eval_bitnot,		to_void_uop,
	"not",		gencode_uop,		flow_uop,
	PRINT(prefix)
};

operator op_and = {
	"&&",		0,
	create_bool,	eval_and,		to_void_binop,
	"and",		gencode_and,		flow_and,
	PRINT(infix)
};
operator op_or = {
	"||",		0,
	create_bool,	eval_or,		to_void_binop,
	"or",		gencode_or,		flow_or,
	PRINT(infix)
};
operator op_not = {
	"!",		0,
	create_ubool,	eval_not,		to_void_uop,
	"not",		gencode_uop,		flow_uop,
	PRINT(prefix)
};
operator op_le = {
	"<=",		0,
	create_cmp,	eval_le,		to_void_binop,
	"le",		gencode_binop,		flow_binop,
	PRINT(infix)
};
operator op_lt = {
	"<",		0,
	create_cmp,	eval_lt,		to_void_binop,
	"lt",		gencode_binop,		flow_binop,
	PRINT(infix)
};
/* (a >= b) == !(a < b) */
/* (a > b) == !(a <= b) */
operator op_eq = {
	"==",		0,
	create_eq,	eval_eq,		to_void_binop,
	"eq",		gencode_binop,		flow_binop,
	PRINT(infix)
};
operator op_comma = {
	",",		0,
	create_comma,	0,			to_void_binop,
	0,		gencode_comma,		flow_binop,
	PRINT(infix)
};
operator op_cond = {
	"?:",		0,
	create_cond,	eval_cond,		to_void_cond,
	0,		gencode_cond,		flow_cond,
	PRINT(cond)
};

operator op_index = {
	"[]",		0,
	create_index,	eval_index,		to_void_binop,
	"get",		gencode_binop,		flow_binop,
	PRINT(index)
};
operator op_ptr = {
	"->",		0,
	create_ptr,	0,			to_void_binop,
	"get",		gencode_binop,		flow_binop,
	PRINT(infix)
};
operator op_dot = {
	".",		0,
	create_dot,	0,			to_void_binop,
	0,		gencode_dot,		flow_binop,
	PRINT(infix)
};

/* ++a == (a += 1) */
/* --a == (a += -1) */
operator op_post_dec = {
	"--",		1,
	create_inc,	0,			to_void_dec,
	0,		gencode_post_dec,	flow_post_op,
	PRINT(postfix)
};
operator op_post_inc = {
	"++",		1,
	create_inc,	0,			to_void_inc,
	0,		gencode_post_inc,	flow_post_op,
	PRINT(postfix)
};

operator op_assign = {
	"=",		1,
	create_assign,	eval_assign,		0,
	0,		gencode_assign,		flow_assign,
	PRINT(infix)
};
operator op_assign_add = {
	"+=",		1,
	create_assign_add, eval_assign_add, 	0,
	"add",		gencode_assign_op,	flow_assign_op,
	PRINT(infix)
};
operator op_assign_mul = {
	"*=",		1,
	create_assign_mul, eval_assign_mul, 	0,
	"mul",		gencode_assign_mul,	flow_assign_op,
	PRINT(infix)
};
operator op_assign_div = {
	"/=",		1,
	create_assign_div, eval_assign_div, 	0,
	"div",		gencode_assign_div,	flow_assign_op,
	PRINT(infix)
};
operator op_assign_mod = {
	"%=",		1,
	create_assign_mod, eval_assign_mod, 	0,
	"mod",		gencode_assign_op,	flow_assign_op,
	PRINT(infix)
};
operator op_assign_lshift = {
	"<<=",		1,
	create_assign_lshift, eval_assign_lshift, 	0,
	"bitshift",	gencode_assign_op,	flow_assign_op,
	PRINT(infix)
};
operator op_assign_and = {
	"&=",		1,
	create_assign_and, eval_assign_and, 	0,
	"and",		gencode_assign_op,	flow_assign_op,
	PRINT(infix)
};
operator op_assign_xor = {
	"^=",		1,
	create_assign_xor, eval_assign_xor, 	0,
	"xor",		gencode_assign_op,	flow_assign_op,
	PRINT(infix)
};
operator op_assign_or = {
	"|=",		1,
	create_assign_or, eval_assign_or, 	0,
	"or",		gencode_assign_op,	flow_assign_op,
	PRINT(infix)
};
