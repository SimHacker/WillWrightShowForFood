#include <util.h>
#include <ps.h>

/****************************************************************************
 * File:   del.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Delete a PostScript datastructure
 */

void ps_del(postscript *p)
{
	postscript *q;

	/* delete a single element (and its complete content) */

	if (!p)
		return;

	switch (p->flags) {
	case p_proc:
		while (p->u.proc) {
			q = p->u.proc;
			p->u.proc = q->next;
			ps_del(q);
		}
		break;
	case p_comment:
	case p_str:
		DELETE(p->u.str.data);
		break;
	}
	DELETE(p);
}

void ps_rm(int n)
{
	/* remove and delete n elements from the ps list */

	while (ps && (n-- > 0)) ps_del(ps_first());
}
