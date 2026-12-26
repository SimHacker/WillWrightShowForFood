#include <util.h>
#include <op.h>
#include <ps.h>

/****************************************************************************
 * File:   cmp.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Return true if two PostScript elements are identical.
 * Complex elements (strings, procs) are NOT considered to be
 * identical.
 */

int ps_cmp(register postscript *p, register postscript *q)
{
	if (!(p && q))
		return 0;

	switch (p->flags | q->flags) {
	case p_null:
	case p_mark:
		return 1;
	case p_num:
	case p_bool:
		return p->u.num == q->u.num;
	case p_xname:
	case p_name:
		return p->u.nm == q->u.nm;
	case p_op:
		return (p->u.op.nr == q->u.op.nr) &&
			(op0(p) == op0(q)) && (op1(p) == op1(q));
	default:
		return 0;
	}   
}           


