#include <util.h>
#include <ps.h>

/****************************************************************************
 * File:   cpy.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Create a copy of a PostScript element.
 */

postscript *ps_cpy(postscript *p)
{
	postscript *q, *r, **s;

	q = NEW(postscript,1);
	*q = *p;
	q->next = 0;

	switch (p->flags) {
	case p_comment:
	case p_str:
		q->u.str.data = NEW(char,p->u.str.len);
		copybytes(q->u.str.data,p->u.str.data,p->u.str.len);
		break;
	case p_proc:
		s = &q->u.proc;
		for (r = p->u.proc ; r ; r = r->next) {
			*s = ps_cpy(r);
			s = &(*s)->next;
		}
	}

	return q;
}
