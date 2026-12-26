#include <util.h>
#include <ps.h>

/****************************************************************************
 * File:   new.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Building a PostScript program
 */

extern int optimize;

/**********************************************************************
 * Adding/Removing from the 'ps' list
 * NOTE: the 'ps' list is a push-down list. Its order is reverse.
 */

postscript *ps = 0;

postscript *ps_first()
{
	postscript *p = ps;

	/* take out the first element and return it */
	if (p) {
		ps = p->next;
		p->next = 0;
	}
	return p;
}

void ps_append(postscript *p)
{
	p->next = ps;
	ps = p;
}

void ps_new(int flags)
{
	postscript *p = NEW(postscript,1);

	/* create a basic element (more fields need to be filled in) */
	p->flags = flags;
	ps_append(p);
}

/**********************************************************************
 * Build nested PostScript arrays.
 */

#ifndef MAXDEPTH
#define MAXDEPTH	64
#endif

postscript *stack[MAXDEPTH], **sp = stack;

int ps_depth()
{
	return sp - stack;
}

void ps_begin_xarray()
{
	if (ps_depth() < MAXDEPTH) {
		*sp++ = ps;
		ps = 0;
	}
}

void ps_end_xarray()
{

	if (ps_depth()) {
		postscript *p = ps;
		ps = *--sp;
		ps_proc(p);
	} else
		ps_xname(s2nm("}"));
}

/**********************************************************************
 * Add PostScript elements to the 'ps' list.
 */

void ps_str(int len, char *data)
{
	ps_new(p_str);
	ps->u.str.len = len;
	ps->u.str.data = NEW(char,len+1);
	copybytes(ps->u.str.data,data,len);
	ps->u.str.data[len] = '\0';
}

void ps_comment(int len, char *data)
{
	extern int comments;

	if (comments) {
		ps_new(p_comment);
		ps->u.str.len = len;
		ps->u.str.data = NEW(char,len);
		copybytes(ps->u.str.data,data,len);
	}
}

void ps_bypass(int len, char *data)
{
	ps_new(p_bypass);
	ps->u.str.len = len;
	ps->u.str.data = NEW(char,len);
	copybytes(ps->u.str.data,data,len);
}

void ps_xname(name *nm)
{
	extern nmhash *opnames;
	int i;

	/* check if the name is an operator name,
	   if it is create an operator (see op.c) */

	if (optimize && (i = (int)find_nmhash(opnames,nm)))
		ps_op(nm,i);
	else
		ps_xname0(nm);
}
