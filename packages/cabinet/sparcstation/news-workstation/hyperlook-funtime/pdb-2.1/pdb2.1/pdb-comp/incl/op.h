#ifndef _op_
#define _op_

/****************************************************************************
 * File:   incl/op.h
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Operator defintions
 */

#include <frame.h>

typedef struct operator operator;

struct operator {
	char	*name;
	short	side_effect;
	expr	*(*create)(operator *,expr *, expr *, expr *);
	expr 	*(*eval)(operator *, expr *, expr *, expr *);
	expr 	*(*to_void)(expr *);
	char	*ps;
	void	(*gencode)(expr *, int, int, frame);
	frame	(*flow)(expr *, frame);
#ifdef DEBUG
	void 	(*print)(operator *,expr *,FILE *);
#endif
};

extern operator op_add;
extern operator op_mul;
extern operator op_div;
extern operator op_mod;
extern operator op_neg;
 
extern operator op_bitor;
extern operator op_bitand;
extern operator op_bitxor;
extern operator op_lshift;
extern operator op_bitnot;

extern operator op_and;
extern operator op_or;
extern operator op_not;
extern operator op_le;
extern operator op_lt;
extern operator op_eq;

extern operator op_post_dec;
extern operator op_post_inc;
extern operator op_cond;
extern operator op_index;
extern operator op_ptr;
extern operator op_dot;
extern operator op_comma;

extern operator op_assign;
extern operator op_assign_add;
extern operator op_assign_mul;
extern operator op_assign_div;
extern operator op_assign_mod;
extern operator op_assign_lshift;
extern operator op_assign_and;
extern operator op_assign_xor;
extern operator op_assign_or;

#endif
