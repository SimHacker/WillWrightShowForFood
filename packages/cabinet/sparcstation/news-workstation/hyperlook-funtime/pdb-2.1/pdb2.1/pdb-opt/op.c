#include <util.h>
#include <op.h>
#include <ps.h>

/****************************************************************************
 * File:   op.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Add operators to the PostScript list. Before the operator
 * is actually added to the list checks are made for possible
 * optimizations. This is generally done by looking at the
 * previous 1 or 2 PostScript elements in the 'ps' list
 * (which is in reverse order).
 * NOTE: comments starting with "**" are actual test examples 
 * which are extracted by a sed script in the Makefile.
 */

extern int share;
nmhash *opnames;

/**************************************************************
 * This routine is used to actually 'roll' the tokens
 * in the 'ps' list.
 */

static postscript *ps_roll0(postscript *p, int n, int bias)
{
	postscript *rest;

	if (p && (n > 0)) {
		rest = ps_roll0(p->next,n-1,bias);
		if (is_op(p,p_index)) {
			ps_num(op0(p) + bias);
			ps_index();
			ps_del(p);
		} else
			ps_append(p);
		return rest;
	} else
		return p;
}

/**************************************************************
 * Generic routine to remove any 'exch' operations
 */


static void ps_rm_exch()
{
	/**% remove exch */
	/** .. exch add --> .. add */
	if (is_op(ps,p_roll) && (op0(ps) == 2))
		ps_rm(1);
}

/**************************************************************
 * Generic routine to modify a routine in case of 
 * an 'exch' operation.
 */

static int ps_change_exch(char *nm)
{
	/**% change exch */
	/** .. exch lt --> .. ge */
	if (is_op(ps,p_roll) && (op0(ps) == 2)) {
		ps_rm(1);
		ps_xname(str2name(nm));
		return 1;
	} else
		return 0;
}

/**************************************************************
 * Add an operator to the 'ps' list.
 */

void ps_op(char *nm, int op)
{
	postscript *p;
	int i, n = 0, m = 0;

	switch (op) {
	case p_exch:
		/**% exch *********************/
		/** 1 2 exch --> 2 1 */
		ps_num(2);
		ps_num(-1);
		ps_roll();
		return;
	case p_dup:
		/**% dup *********************/
		/** 1 2 dup 3  --> 1 2 2 3 */
		ps_num(0);
		ps_index();
		return;
	case p_pop:
		/**% pop *********************/
		/** 1 2 pop 3  --> 1 3 */
		if (is_constant(ps)) {
			ps_rm(1);
			return;
		}
		if (is(ps,p_op)) {
			switch (ps->u.op.nr) {
			case p_copy:
				/** .. 1 copy pop --> .. */
				if (op0(ps) == 1) {
					ps_rm(1);
					return;
				}
				/** .. 2 copy pop --> .. 1 index */
				if (op0(ps) == 2) {
					ps_rm(1);
					ps_num(1);
					ps_index();
					return;
				}
				break;
			case p_index: 
				/** .. 10 index pop --> .. */
				ps_rm(1);
				return;
			case p_pop:
				/** .. exch pop pop --> .. pop pop */
				/** .. 3 1 roll pop pop pop --> .. pop pop pop */

				i = 2;
				for (p = ps->next ; is_op(p,p_pop) ;
						p = p->next, i++);
				if (is_op(p,p_roll) && (op0(p) == i)) {
					ps_rm(i);
					while (i--)
						ps_pop();
					return;
				}
				break;
			case p_not: /** .. not pop --> .. pop */
			case p_neg: /** .. neg pop --> .. pop */
			case p_cvi: /** .. cvi pop --> .. pop */
				ps_rm(1);
				ps_pop();
				return;
			case p_eq:	/** .. eq pop --> .. pop pop */
			case p_ne:	/** .. ne pop --> .. pop pop */
			case p_ge:	/** .. ge pop --> .. pop pop */
			case p_le:	/** .. le pop --> .. pop pop */
			case p_gt:	/** .. gt pop --> .. pop pop */
			case p_lt:	/** .. lt pop --> .. pop pop */
			case p_add:	/** .. add pop --> .. pop pop */
			case p_sub:	/** .. sub pop --> .. pop pop */
			case p_mul:	/** .. mul pop --> .. pop pop */
			case p_div:	/** .. div pop --> .. pop pop */
			case p_idiv:	/** .. idiv pop --> .. pop pop */
			case p_max:	/** .. max pop --> .. pop pop */
			case p_min:	/** .. min pop --> .. pop pop */
				ps_rm(1);
				ps_pop();
				ps_pop();
				return;
			}
		}
		break;
	case p_index:
		/**% index *********************/
		if (!is(ps,p_num)) {
			ps_xname0(nm);
			return;
		}
		n = ps->u.num;
		ps_rm(1);

		/* -2 index --> error */
		if (n < 0) return;

		/** .. /a 1 2 2 index --> .. /a 1 2 /a */
		for (i = 0, p = ps ; (i < n) && is_constant(p) ;
				p = p->next, i++);
		if ((i == n) && is_const(p)) {
			postscript *s = NEW(postscript,1);
			*s = *p;
			ps_append(s);
			return;
		}

		/** .. 0 index 2 index --> .. 2 copy exch */
		if ((n == 2) && is_op(ps,p_index) && (op0(ps) == 0)) {
			ps_rm(1);
			ps_num(2);
			ps_copy();
			ps_exch();
			return;
		}

		/** .. 10 index 11 index --> .. 10 index dup */
		if (is_op(ps,p_index) && (op0(ps) == n-1)) {
			ps_num(0);
			ps_index();
			return;
		}
		
		/** .. 1 index 1 index --> .. 2 copy */
		/** .. 2 index 2 index 2 index --> .. 3 copy */

		for (i = 0, p = ps ; is_op(p,p_index) &&
				(op0(p) == n) && (i < n) ; p = p->next, i++);
		if (n && (i == n)) {
			ps_rm(n);
			ps_num(n+1);
			ps_copy();
			return;
		}
		break;
	case p_roll:
		/**% roll *********************/
		if (!(is(ps,p_num) && is(ps->next,p_num))) {
			ps_xname0(nm);
			return;
		}

		n = ps->next->u.num;
		m = ps->u.num;
		ps_rm(2);

		if (n <= 0) return;

		/** .. 2 2 roll --> .. */
		if ((m = m % n) == 0) return;

		/** .. 5 3 roll --> .. 5 -2 roll */
		/** .. 5 -3 roll --> .. 5 2 roll */
		/** .. 3 -2 roll --> .. 3 1 roll */
		/** .. 3 2 roll --> .. 3 -1 roll */
		if (abs(m) > (n>>1)) {
			if (m < 0)
				m = n + m;
			else
				m = -(n - m);
			ps_num(n);
			ps_num(m);
			ps_roll();
			return;
		}

		/** .. 5 2 roll 5 1 roll --> .. 5 -2 roll */
		if (is_op(ps,p_roll) && (op0(ps) == n)) {
			m += op1(ps);
			ps_rm(1);
			ps_num(n);
			ps_num(m);
			ps_roll();
			return;
		}

		/** .. 1 index 3 -1 roll --> .. exch dup */
		if (is_op(ps,p_index) && (op0(ps) == n-2) && (m == -1)) {
			ps_rm(1);
			ps_num(n-1);
			ps_num(-1);
			ps_roll();
			ps_num(0);
			ps_index();
			return;
		}
		/** .. 1 index 3 1 roll --> .. 1 index exch */
		if ((n == 3) && (m == 1) && is_op(ps,p_index) &&
		    (op0(ps) == 1)) {
			ps_num(2);
			ps_num(-1);
			ps_roll();
			return;
		}

		/** .. dup 2 -1 roll --> .. dup */
		/** .. dup dup 3 2 roll --> .. dup dup */
		for (i = 1, p = ps ; is_op(p,p_index) && (op0(p) == 0) &&
				(i < n) ; p = p->next, i++);
		if (i == n) return;

		/** .. 1 2 3 3 -1 roll --> .. 2 3 1 */
		/** .. 1 2 3 3 1 roll --> .. 3 1 2 */
		/** .. 2 index 2 3 3 -1 roll --> .. 2 3 4 index */
		/** .. 1 2 3 index 3 1 roll --> .. 1 index 1 2 */
		/** .. 3 index 3 index exch --> .. 2 index 4 index */
		for (i = 0, p = ps ; (i < n) && 
			(is_constant(p) || 
			(is_op(p,p_index) && (op0(p) >= (n - (i+1))))) ;
			i++, p = p->next);
		if (i == n) {
			postscript *q = ps;
			ps = p;

			m = (m < 0) ? -m : n - m;
			n -= m;

			q = ps_roll0(q,n,-m);
			ps_roll0(q,m,n);
			return;
		}
		break;
	case p_copy:
		/**% copy *********************/
		if (!is(ps,p_num)) {
			ps_xname0(nm);
			return;
		}

		n = ps->u.num;
		ps_rm(1);

		if (n <= 0) return;

		/** .. 1 copy --> .. dup */
		if (n == 1) {
			ps_num(0);
			ps_index();
			return;
		}
		
		/** .. 1 2 3 3 copy --> .. 1 2 3 1 2 3 */
		/** .. 1 /a 2 copy --> .. 1 /a 1 /a */
		/** .. (a) /a 2 copy --> .. (a) /a 2 copy */
		for (i = 0, p = ps ; (i < n) && is_const(p) ;
			p = p->next, i++);
		if (i == n) {
			while (i--) {
				ps_num(n-1);
				ps_index();
			}
			return;
		}
		
		break;

	case p_true:
		ps_bool(1);
		return;
	case p_false:
		ps_bool(0);
		return;
	case p_null:
		ps_null();
		return;

	case p_if:
		/**% if *********************/
		/** .. {} if --> .. pop */
		if (is(ps,p_proc) && (!ps->u.proc)) {
			ps_rm(1);
			ps_pop();
			return;
		}
		if (ps && is(ps->next,p_bool)) {
			/** true {..} if --> .. */
			/** .. false {..} if --> .. */
			if (ps->next->u.num) {
				p = ps_first();
				ps_rm(1);
				ps_append(p);
				ps_exec();
			} else 
				ps_rm(2);
			return;
		}
		break;
	case p_ifelse:
		/**% ifelse *********************/
		if (is(ps,p_proc) && (!ps->u.proc)) {
			/** .. {..} {} ifelse --> .. {..} if */
			if (is(ps->next,p_proc) && (!ps->next->u.proc)) {
				/** .. {} {} ifelse --> .. pop */
				ps_rm(2);
				ps_pop();
			} else {
				ps_rm(1);
				ps_if();
			}
			return;
		}
		if (ps && is(ps->next,p_proc) && (!ps->next->u.proc)) {
			/** .. {} {..} ifelse --> .. not {..} if */
			p = ps_first();
			ps_rm(1);
			ps_not();
			ps_append(p);
			ps_if();
			return;
		}
		if (ps && ps->next && is(ps->next->next,p_bool)) {
			/** true {.t.} {.f.} ifelse --> .t. */
			/** false {.t.} {.f.} ifelse --> .f. */
			if (ps->next->next->u.num) {
				ps_rm(1);
				p = ps_first();
			} else {
				p = ps_first();
				ps_rm(1);
			}
			ps_rm(1);
			ps_append(p);
			ps_exec();
			return;
		}
		/** .. {..0 x} {..1 x} ifelse --> .. {..0} {..1} ifelse x */
		/** .. {..0 send} {..1 send} ifelse --> .. {..0 send} {..1 send} ifelse */
		if (is(ps,p_proc) && is(ps->next,p_proc) && 
			(!(is(ps->u.proc,p_xname) && 
			  (ps->u.proc->u.nm == s2nm("send")))) &&
				ps_cmp(ps->u.proc,ps->next->u.proc)) {
			postscript *q;

			p = ps->u.proc;
			ps->u.proc = p->next;

			q = ps->next->u.proc;
			ps->next->u.proc = q->next;
			ps_del(q);

			ps_ifelse();
			ps_append(p);
			return;
		}

		/** .. {..0 exit} {..1} ifelse --> .. {..0 exit} if ..1 */
		if (is(ps->next,p_proc) && is_op(ps->next->u.proc,p_exit)) {
			p = ps_first();
			ps_if();
			ps_append(p);
			ps_exec();
			return;
		}

		/** .. {..0} {..1 exit} ifelse --> .. not {..1 exit} if ..0 */
		if (is(ps,p_proc) && is_op(ps->u.proc,p_exit)) {
			postscript *q;

			p = ps_first();
			q = ps_first();
			ps_not();
			ps_append(p);
			ps_if();
			ps_append(q);
			ps_exec();
			return;
		}
		/** .. {true} {false} ifelse --> .. */
		/** .. {false} {true} ifelse --> .. not */
		if (is(ps,p_proc) && is(ps->next,p_proc) &&
		    is(ps->u.proc,p_bool) && is(ps->next->u.proc,p_bool) &&
		    (!ps->u.proc->next) && (!ps->next->u.proc->next)) {
			i = ps->u.proc->u.num;
			ps_rm(2);
			if (i) ps_not();
			return;
		}
		break;
	case p_cvx:
		/**% cvx *********************/
		/** {...} cvx --> {...} */
		/** .. true cvx --> .. true */
		/** .. [ cvx --> .. [ */
		/** .. 123 cvx --> .. 123 */
		/** ... cvx cvx --> ... cvx */
		if (is(ps,p_proc|p_num|p_mark|p_bool) || is_op(ps,p_cvx))
			return;
		break;
	case p_exec:
		/**% exec *********************/
		/** {...} exec --> ... */
		/** .. 3 {2 add} exec --> .. 5 */
		if (is(ps,p_proc)) {
			p = ps_first();
			ps_exec0(p->u.proc);
			ps_del(p);
			return;
		}
		/** .. /abc cvx exec --> .. abc */
		if (is_op(ps,p_cvx) && is(ps->next,p_name) &&
		    valid_ps_name(ps->next->u.nm,namelen(ps->next->u.nm))) {
			nm = ps->next->u.nm;
			ps_rm(2);
			ps_xname(nm);
			return;
		}

		/** 0 exec --> 0 */
		/** /a exec --> /a */
		/** null exec --> null */
		if (is_const(ps)) return;
		break;
	case p_not:
		/**% not *********************/
		/** true not --> false */
		/** false not --> true */
		if (is(ps,p_bool)) {
			ps->u.num = ps->u.num ? 0 : 1;
			return;
		}
		/** 1 not --> -2 */
		if (is(ps,p_num)) {
			ps->u.num = ~((int)ps->u.num);
			return;
		}
		if (is(ps,p_op)) {
			/** .. not not --> .. */
			/** .. ne not --> .. eq */
			/** .. eq not --> .. ne */
			/** .. lt not --> .. ge */
			/** .. gt not --> .. le */
			/** .. le not --> .. gt */
			/** .. ge not --> .. lt */
			switch (ps->u.op.nr) {
			case p_ne:	ps_rm(1); ps_eq(); return;
			case p_eq:	ps_rm(1); ps_ne(); return;
			case p_lt:	ps_rm(1); ps_ge(); return;
			case p_gt:	ps_rm(1); ps_le(); return;
			case p_le:	ps_rm(1); ps_gt(); return;
			case p_ge:	ps_rm(1); ps_lt(); return;
			case p_not:	ps_rm(1); return;
			}
		}
		break;
	case p_neg:
		/**% neg *********************/
		/** 3 neg --> -3 */
		/** -3 neg --> 3 */
		if (is(ps,p_num)) {
			ps->u.num = -ps->u.num;
			return;
		}
		/** ... neg neg --> ... */
		if (is_op(ps,p_neg)) {
			ps_rm(1);
			return;
		}
		break;
	case p_add:
		/**% add *********************/
		ps_rm_exch();
		/** .. neg add --> .. sub */
		if (is_op(ps,p_neg)) {
			ps_rm(1);
			ps_sub();
			return;
		}
		/** .. 0 add --> .. */
		if (is_num(ps,0)) {
			ps_rm(1);
			return;
		}
		/** .. -3 add --> .. 3 sub */
		if (is(ps,p_num) && (ps->u.num < 0)) {
			ps->u.num = -ps->u.num;
			ps_sub();
			return;
		}
		/** .. 8 sub 5 add --> .. 3 sub */
		if (is(ps,p_num) && is_op(ps->next,p_sub) && 
		    is(ps->next->next,p_num)) {
			double n = ps->next->next->u.num - ps->u.num;
			ps_rm(3);
			ps_num(n);
			ps_sub();
			return;
		}
		/** .. 8 add 5 add --> .. 13 add */
		if (is(ps,p_num) && is_op(ps->next,p_add) &&
		    is(ps->next->next,p_num)) {
			double n = ps->next->next->u.num + ps->u.num;
			ps_rm(3);
			ps_num(n);
			ps_add();
			return;
		}

		/** .. 3 4 add --> .. 7 */
		if (is(ps,p_num) && is(ps->next,p_num)) {
			ps->next->u.num += ps->u.num;
			ps_rm(1);
			return;
		}
		break;
	case p_sub:
		/**% sub *********************/
		/** .. neg sub --> .. add */
		if (is_op(ps,p_neg)) {
			ps_rm(1);
			ps_add();
			return;
		}
		/** .. 0 sub --> .. */
		if (is_num(ps,0)) {
			ps_rm(1);
			return;
		}
		/** .. -3 sub --> .. 3 add */
		if (is(ps,p_num) && (ps->u.num < 0)) {
			ps->u.num = -ps->u.num;
			ps_add();
			return;
		}
		/** .. 8 add 5 sub --> .. 3 add */
		if (is(ps,p_num) && is_op(ps->next,p_add) && 
		    is(ps->next->next,p_num)) {
			double n = ps->next->next->u.num - ps->u.num;
			ps_rm(3);
			ps_num(n);
			ps_add();
			return;
		}
		/** .. 8 sub 5 sub --> .. 13 sub */
		if (is(ps,p_num) && is_op(ps->next,p_sub) && 
		    is(ps->next->next,p_num)) {
			double n = ps->next->next->u.num + ps->u.num;
			ps_rm(3);
			ps_num(n);
			ps_sub();
			return;
		}
		/** 3 4 sub --> -1 */
		if (is(ps,p_num) && is(ps->next,p_num)) {
			ps->next->u.num -= ps->u.num;
			ps_rm(1);
			return;
		}
		break;
	case p_mul:
		/**% mul *********************/
		ps_rm_exch();
		/** .. 0 mul --> .. pop 0 */
		if (is_num(ps,0)) {
			p = ps_first();
			ps_pop();
			ps_append(p);
			return;
		}
		/** 3 4 mul --> 12 */
		if (is(ps,p_num) && is(ps->next,p_num)) {
			ps->next->u.num *= ps->u.num;
			ps_rm(1);
			return;
		}
		break;
	case p_div:
		/**% div *********************/
		/** .. 1 div --> .. */
		if (is_num(ps,1)) {
			ps_rm(1);
			return;
		}
		/** 3 4 div --> 0.75 */
		if (is(ps,p_num) && is(ps->next,p_num) && (ps->u.num != 0)) {
			ps->next->u.num /= ps->u.num;
			ps_rm(1);
			return;
		}
		break;
	case p_max:
		/**% max *********************/
		ps_rm_exch();
		/** .. 3 4 max --> .. 4 */
		/** .. 4 3 max --> .. 4 */
		if (is(ps,p_num) && is(ps->next,p_num)) {
			ps->next->u.num = max(ps->next->u.num,ps->u.num);
			ps_rm(1);
			return;
		}
		break;
	case p_min:
		/**% min *********************/
		ps_rm_exch();
		/** .. 3 4 min --> .. 3 */
		/** .. 4 3 min --> .. 3 */
		if (is(ps,p_num) && is(ps->next,p_num)) {
			ps->next->u.num = min(ps->next->u.num,ps->u.num);
			ps_rm(1);
			return;
		}
		break;
	case p_cvi:
		/**% cvi *********************/
		/** .. 1.5 cvi --> 1 */
		if (is(ps,p_num)) {
			ps->u.num = (int)ps->u.num;
			return;
		}
		/** .. (1.5) cvi --> 1 */
		if (is(ps,p_str)) {
			int i = atoi(ps->u.str.data);
			ps_rm(1);
			ps_num(i);
			return;
		}
		/** .. cvi cvi --> .. cvi */
		/** .. idiv cvi --> .. idiv */
		if (is_op(ps,p_cvi) || is_op(ps,p_idiv))
			return;
		break;
	case p_eq:
		/**% eq *********************/
		ps_rm_exch();
		/** .. 3 3 eq --> .. true */
		if (is_const(ps) && is_const(ps->next) && ps_cmp(ps,ps->next)) {
			ps_rm(2);
			ps_bool(1);
			return;
		}
		/** .. dup eq --> .. pop true */
		if (is_op(ps,p_index) && (op0(ps) == 0)) {
			ps_rm(1);
			ps_pop();
			ps_bool(1);
			return;
		}
		break;
	case p_ne:
		/**% ne *********************/
		ps_rm_exch();
		/** .. 3 3 ne --> .. false */
		if (is_const(ps) && is_const(ps->next) && ps_cmp(ps,ps->next)) {
			ps_rm(2);
			ps_bool(0);
			return;
		}
		/** .. dup ne --> .. pop false */
		if (is_op(ps,p_index) && (op0(ps) == 0)) {
			ps_rm(1);
			ps_pop();
			ps_bool(0);
			return;
		}
		break;
	case p_lt:
		/**% lt *********************/
		/** .. exch lt --> .. ge */
		if (ps_change_exch("ge")) return;
		/** .. 2 3 lt --> .. true */
		/** .. 3 3 lt --> .. false */
		/** .. 3 2 lt --> .. false */
		if (is(ps,p_num) && is(ps->next,p_num)) {
			int v = ps->next->u.num < ps->u.num;
			ps_rm(2);
			ps_bool(v);
			return;
		}
		break;
	case p_gt:
		/**% gt *********************/
		/** .. exch gt --> .. le */
		if (ps_change_exch("le")) return;
		/** .. 2 3 gt --> .. false */
		/** .. 3 3 gt --> .. false */
		/** .. 3 2 gt --> .. true */
		if (is(ps,p_num) && is(ps->next,p_num)) {
			int v = ps->next->u.num > ps->u.num;
			ps_rm(2);
			ps_bool(v);
			return;
		}
		break;
	case p_le:
		/**% le *********************/
		/** .. exch le --> .. gt */
		if (ps_change_exch("gt")) return;
		/** .. 2 3 le --> .. true */
		/** .. 3 3 le --> .. true */
		/** .. 3 2 le --> .. false */
		if (is(ps,p_num) && is(ps->next,p_num)) {
			int v = ps->next->u.num <= ps->u.num;
			ps_rm(2);
			ps_bool(v);
			return;
		}
		break;
	case p_ge:
		/**% ge *********************/
		/** .. exch ge --> .. lt */
		if (ps_change_exch("lt")) return;
		/** .. 2 3 ge --> .. false */
		/** .. 3 3 ge --> .. true */
		/** .. 3 2 ge --> .. true */
		if (is(ps,p_num) && is(ps->next,p_num)) {
			int v = ps->next->u.num >= ps->u.num;
			ps_rm(2);
			ps_bool(v);
			return;
		}
		break;

	case p_array_close:
		/**% ] *********************/
		/** .. [] --> .. //nullarray */
		/** .. [0] --> .. [0] */
		if (share && is(ps,p_mark)) {
			ps_rm(1);
			ps_xname(s2nm("//nullarray"));
			return;
		}
		break;
	case p_array:
		/**% array *********************/
		/** .. 0 array --> .. //nullarray */
		/** .. 1 array --> .. 1 array */
		if (share && is_num(ps,0)) {
			ps_rm(1);
			ps_xname(s2nm("//nullarray"));
			return;
		}
		break;
	case p_string:
		/**% string *********************/
		/** .. 0 string --> .. //nullstring */
		/** .. () --> .. //nullstring */
		/** .. 1 string --> .. 1 string */
		if (share && is_num(ps,0)) {
			ps_rm(1);
			ps_xname(s2nm("//nullstring"));
			return;
		}
		break;
	case p_type:
		/**% type *********************/
		/**.. (..) type --> .. /stringtype */
		/**.. (..) dup type --> .. (..) /stringtype */
		/**.. /abc type --> .. /nametype */
		/**.. 12 type --> .. /integertype */
		/**.. 1.2 type --> .. /realtype */
		/**.. [ type --> .. /marktype */
		/**.. true type --> .. /booleantype */
		/**.. null type --> .. /nulltype */
		/**.. {..} type --> .. /arraytype */
		/**.. {..} dup type --> .. {..} /arraytype */
		if (is_op(ps,p_index) && (op0(ps) == 0))
			p = ps->next;
		else
			p = ps;
		if (!p) break;
		switch (p->flags) {
		case p_num:	if (p->u.num == (int)p->u.num) {
					ps_rm(1); 
					ps_name(s2nm("integertype"));
				} else {
					ps_rm(1); 
					ps_name(s2nm("realtype"));
				}
				return;
		case p_str:	ps_rm(1); ps_name(s2nm("stringtype")); return;
		case p_name:	ps_rm(1); ps_name(s2nm("nametype")); return;
		case p_mark:	ps_rm(1); ps_name(s2nm("marktype")); return;
		case p_bool:	ps_rm(1); ps_name(s2nm("booleantype")); return;
		case p_null:	ps_rm(1); ps_name(s2nm("nulltype")); return;
		case p_proc:	ps_rm(1); ps_name(s2nm("arraytype")); return;
		}
		break;
	case p_def:
		if (!ps_depth()) {
			ps_xname0(s2nm("def"));
			ps_output();
			return;
		}
		break;
	case p_for:
		/**% for *********************/
		if (is(ps,p_proc) && is(ps->next,p_num) && 
		    is(ps->next->next,p_num) && is(ps->next->next->next,p_num)) {
			postscript **q;
			int from = ps->next->next->next->u.num;
			int step = ps->next->next->u.num;
			int to = ps->next->u.num;

			if ((from != ps->next->next->next->u.num) ||
			    (step != ps->next->next->u.num) ||
			    (to != ps->next->u.num) ||
			    (step == 0)) break;

			/** .. 0 1 0 {.x.} for --> .. 0 .x. */
			/** .. 10 -1 10 {.x.} for --> .. 10 .x. */
			if (from == to) {
				p = ps_first();
				ps_rm(2);
				ps_append(p);
				ps_exec();
				return;
			}
			/** .. 10 1 0 {.x.} for --> .. */
			/** .. 0 -1 10 {.x.} for --> .. */
			if (((step > 0) && (from > to)) ||
			    ((step < 0) && (from < to))) {
				ps_rm(4);
				return;
			}

			for (m = 1,i = 0, q = &ps->u.proc ; 
				*q && (*q)->next ; q = &(*q)->next, i++) {
				if (!is(*q,p_const|p_xname|p_op)) m = 0;
				if (is_op(*q,p_exit)) m = 0;
			}

			if (step < 0)
				n = ((from - to) / -step) + 1;
			else
				n = ((to - from) / step) + 1;
			if (*q) i++;
			if (*q && (!is(*q,p_const|p_xname|p_op))) m = 0;

			/** .. 0 1 10 {pop .x.} for --> .. 11 {.x.} repeat */
			/** .. 10 -1 0 {pop .x.} for --> .. 11 {.x.} repeat */
			/** .. 14 -2 0 {pop .x.} for --> .. 8 {.x.} repeat */
			/** .. 0 5 41 {pop .x.} for --> .. 9 {.x.} repeat */
			/** .. -100 -50 -530 {pop .x.} for --> .. 9 {.x.} repeat */
			/** .. 0 1 2 {pop x} for --> .. x x x */
			/** .. 3 -2 0 {pop x} for --> .. x x */
			/** .. 0 1 2 {x} for --> .. 0 x 1 x 2 x */
			/** .. 3 -2 0 {x} for --> .. 3 x 1 x */
			if (is_op(*q,p_pop)) {
				ps_del(*q);
				*q = 0;

				p = ps_first();
				ps_rm(3);
				ps_num(n);
				ps_append(p);
				ps_repeat();
				return;
			} else if (m && (((i+1) * n * 8) < ((i * 8) + 64))) {
				p = ps_first();
				ps_rm(3);
				while (n-- > 1) {
					ps_num(from);
					ps_append(ps_cpy(p));
					ps_exec();
					from += step;
				}
				ps_num(from);
				ps_append(p);
				ps_exec();
				return;
			}
		}
		break;
	case p_repeat:
		/**% repeat *********************/
		/** .. 0.1 {..} repeat --> .. 0.1 {..} repeat */
		if (is(ps,p_proc) && is(ps->next,p_num) && 
		    ((n = ps->next->u.num) >= 0) &&
		    (n == ps->next->u.num)) {
			n = ps->next->u.num;
			/** .. 0 {..} repeat --> .. */
			if (n == 0) {
				ps_rm(2);
				return;
			}
			/** .. 4 {pop} repeat --> .. pop pop pop pop */
			/** .. 7 {pop} repeat --> .. 7 {pop} repeat */
			/** .. 2 {x y} repeat --> .. x y x y */
			/** .. 4 {x y} repeat --> .. 4 {x y} repeat */
			/** .. 100 {} repeat --> .. */
			/** .. 1 {{..} if} repeat --> .. 1 {{..} if} repeat */
			/** .. 1 {pop exit} repeat --> .. 1 {pop exit} repeat */
			for (i = 0, p = ps->u.proc ; 
				is(p,p_const|p_xname|p_op) &&
				(!is_op(p,p_exit)) ; p = p->next, i++);
			if ((!p) && (i == 0)) {
				ps_rm(2);
				return;
			} else if ((!p) && ((i * n * 8) < ((i * 8) + 48))) {
				p = ps_first();
				ps_rm(1);
				while (n-- > 1) {
					ps_append(ps_cpy(p));
					ps_exec();
				}
				ps_append(p);
				ps_exec();
				return;
			}

		}
		break;
	}

	ps_new(p_op);
	ps->u.op.nm = str2name(nm);
	ps->u.op.nr = op;
	op0(ps) = n;
	op1(ps) = m;
}

/**************************************************************
 * Initialize the operator names.
 */

#define INITOP(p)	add_nmhash(opnames,s2nm(#p),(void *)p_##p)

void init_opnames()
{
	INITOP(roll);
	INITOP(copy);
	INITOP(index);
	INITOP(pop);
	INITOP(dup);
	INITOP(exch);

	INITOP(null);
	INITOP(true);
	INITOP(false);

	INITOP(if);
	INITOP(ifelse);

	INITOP(not);
	INITOP(eq);
	INITOP(ne);
	INITOP(gt);
	INITOP(ge);
	INITOP(lt);
	INITOP(le);

	INITOP(neg);
	INITOP(add);
	INITOP(sub);
	INITOP(mul);
	INITOP(div);
	INITOP(idiv);
	INITOP(cvi);
	INITOP(max);
	INITOP(min);
	
	INITOP(exit);
	INITOP(cvx);
	INITOP(exec);

	INITOP(array);
	INITOP(string);
	INITOP(def);

	INITOP(type);
	INITOP(for);
	INITOP(repeat);

	/* exeptions ']' '}' */
	add_nmhash(opnames,s2nm("]"),(void *)p_array_close);
	add_nmhash(opnames,s2nm("}"),(void *)p_xarray_close);
}

void destroy_opnames()
{
	del_nmhash(opnames);
	opnames = 0;
}
