#include <util.h>
#include <ps.h>
#include <op.h>

/****************************************************************************
 * File:   exec.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Re-execute PostScript elements. This is used when the
 * exec operator transforms "{...} exec" into "...". The
 * content of the executed array is then added to 'ps'
 * as if it was read from the input.
 */

void ps_exec0(postscript *p)
{
	if (!p) return;
	ps_exec0(p->next);

	switch (p->flags) {
	case p_num:
		ps_num(p->u.num); 
		break;
	case p_str:
		ps_str(p->u.str.len,p->u.str.data); 
		break;
	case p_comment:
		ps_comment(p->u.str.len,p->u.str.data); 
		break;
	case p_name:
		ps_name(p->u.nm); 
		break;
	case p_xname:
		ps_xname(p->u.nm);
		break;
	case p_mark:
		ps_mark();
		break;
	case p_bool:
		ps_bool(p->u.num);
		break;
	case p_null:
		ps_null();
		break;
	case p_proc:
		ps_append(ps_cpy(p));
		break;
	case p_op:
		switch(p->u.op.nr) {
		case p_roll:
			ps_num(op0(p));
			ps_num(op1(p));
			break;
		case p_copy:
		case p_index:
			ps_num(op0(p));
			break;
		}
		ps_op(p->u.op.nm,p->u.op.nr);
		break;
	}
}

