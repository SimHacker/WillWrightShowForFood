#include <util.h>
#include <texpr.h>
#include <struct.h>
#include <class.h>

/*******************************************************************************
 * File:   type/cmp.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * compare type expressions
 * return value:
 *	t_same:	They are the same
 *	t_different: They are not the same.
 *	t_similar: Type any compared to some other type
 */

cmp_texpr_result cmp_texpr(register texpr *t1, register texpr *t2)
{
	if (t1 == t2)
		return t_same;

	switch (t1->flags | t2->flags) {
	case t_number:
		return (t1->flags & t_float) ? t_similar : t_different;
	case t_ptr:
		return cmp_texpr(t1->u_ptr,t2->u_ptr);
	default:
		if ((t1->flags & t_any) || (t2->flags & t_any))
			return t_similar;
		else
			return t_different;
	}
}

/*******************************************************************************
 * Match type expressions
 * return value:
 *	t_same: They are the same
 *	t_similar: 'from' can be assigned to 'to' without type conversion
 *	t_different: There are not the same
 */

cmp_texpr_result match_texpr(register texpr *to, register texpr *from)
{
	register structure *s1, *s2;
	register class *c1, *c2;
	register int i;

	/* return true if type 'from' is a super type of 
	   'to' (no conversion needed) */

	if (to == from)
		return t_same;

	if (to->flags & t_tdef)
		return (to->real->flags & t_any) ?
			t_different : match_texpr(to->real,from);

	if (from->flags & t_tdef)
		return (from->real->flags & t_any) ?
			t_different : match_texpr(to,from->real);

	if (to->flags & (t_struct|t_class))
		return t_different;
	if (to->flags & t_any)
		return t_similar;
	if (from->flags & t_null)
		return (to->flags & (t_name|t_string|t_array|t_dict|t_inst)) ?
			t_similar : t_different;

	switch (to->flags | from->flags) {
	case t_int:
	case t_float:
	case t_name:
	case t_string:
	case t_bool:
		return t_same;
	case t_number:
		return (to->flags & t_float) ? t_similar : t_different;
	case t_dict:
		s1 = find_struct(from->u_dict);
		s2 = find_struct(to->u_dict);
		if ((s1 && (s1->nr == 0)) || (s2 && (s2->nr == 0)))
			return t_similar;
		return t_different;
	case t_inst:
		if (from->u_inst == to->u_inst)
			return t_same;
		if ((c1 = find_class(from->u_inst)) &&
		    (c2 = find_class(to->u_inst))) {
			for (i = 0 ; i < c1->nrparents ; i++)
				if (c1->parent[i] == c2)
					return t_same;
			if (c1->superstruct &&
			    (c1->superstruct == c2->superstruct))
				return t_similar;
		}
		return t_different;
	case t_inst|t_dict:
		if (from->flags == t_inst) {
			c1 = find_class(from->u_inst);
			s2 = find_struct(to->u_dict);
			if (c1 && s2 && (s2 == c1->superstruct))
				return t_similar;
			if (s2 && (s2->nr == 0))
				return t_similar;
		}
		return t_different;
	case t_array:
		return match_texpr(to->u_ptr,from->u_ptr);
	default:
		return t_different;
	}
}

