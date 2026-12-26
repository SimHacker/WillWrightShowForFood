#include <util.h>
#include <stat.h>
#include <context.h>
#include <func.h>

/****************************************************************************
 * File:   stat/code.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Generate code for statements.
 * Special care is needed when generating code for return statements.
 * A return statement in a loop may require a continuation boolean.
 * This is a boolean which indicates whether execution should continue
 * as normal or that the function should return:
 * For example:
 *	while (i++ > 10) {
 *		if (i == 100) return 4;
 *	}
 *	return i + 100;
 *
 * generates something like:
 *	{
 *		i dup 1 add /i exch store 10 gt {true exit} if
 *		i 100 eq {4 false exit} if
 *	} loop {
 *		i 100 add
 *	} if
 *
 * More chalenging is the return from forall-loop:
 *	forall (k;;systemdict) {
 *		if (k == /SPECIAL} 
 *			return 1;
 *	}
 *	return 0;
 *
 * this generates something like:
 *	true systemdict {
 *		/SPECIAL eq {1 false exit} if
 *	} forall {0} if
 */

#ifndef DEFAULTLABEL
#define DEFAULTLABEL	"$dEfAUlT"
#endif

/****************************************************************************
 * Generate debugging code
 */

static void db(stat *s, frame f, int d)
{
	extern char *inputfunc;

	if (dbcode && inputfunc && s && (s->flags != s_stat) && s->p.file) {
		char str[512];
		identifier *id;
		int i;
		char *p;

		for (i = 0 ; i < ctx->offset ; i++)
			if (in(f,i)) d++;

		sprintf(str,"%s %d %s %d ",s->p.file,s->p.ln,inputfunc,d);
		p = str + strlen(str);

		for (i = 0 ; i < ctx->offset ; i++)
			if (in(f,i)) {
				for (id = ctx->idents ; id ; id = id->next) {
					if ((id->storage == store_local) && 
					    (id->offset == i) &&
					    (!(id->id.type->real->flags &
					      t_struct))) {
						sprintf(p,"%s ",id->id.nm);
						p += strlen(p);
						break;
					}
				}
			}
		oprintf("%S %X ",str,p - str,s2nm("$db"));
	} 
}

/****************************************************************************
 * Utillities to generate switch statements.
 */

static char *switch_dict_name(int nr)
{
	static char str[32];
	extern char *inputfunc;

	if (inputfunc)
		sprintf(str,"%s$s%d",inputfunc,nr);
	else
		sprintf(str,"$s%d",nr);
	return str;
}

static void switch_case_label(expr *e, int d)
{
	if (e)
		expr_code(e,1,d,empty);
	else
		oprintf("%L ",s2nm(DEFAULTLABEL));
}

static void switch_case_get(expr *e, int nr)
{
	if (e) {
		if (e->flags == e_name)
			oprintf("%L ",e->u_name);
		else {
			if (nr)
				oprintf("%s ",switch_dict_name(nr));
			else
				oprintf("currentdict ");
			expr_code(e,1,1,empty);
			oprintf("get ");
		}
	} else
		oprintf("%M ",s2nm(DEFAULTLABEL));
}

/****************************************************************************
 * Generate code inside a loop
 */

static void code_loop(stat *s, frame in, frame out, frame xit, int c, int d)
{
	int depth, cont, n, rep;
	branch *b;
	frame f, nxt;

	if (!s) {
		frame_set(out,d,in);
		return;
	}

	frame_set(s->input,d,in);
	in = s->input;
	nxt = s->next ? s->next->input : out;
	db(s,in,d);

	switch (s->flags) {
	case s_stat:
		code_loop(s->u_stat.first,s->input,nxt,xit,c,d);
		return;
	case s_if:
		f = or(s->u_if.t->input,s->u_if.f->input);
		expr_code(s->u_expr.e,1,d,f);
		oprintf("{");
		code_loop(s->u_if.t,f,nxt,xit,c,d);
		oprintf("}{");
		code_loop(s->u_if.f,f,nxt,xit,c,d);
		oprintf("}ifelse ");
		break;
	case s_expr:
		if (s->u_expr.e)
			expr_code(s->u_expr.e,0,d,nxt);
		break;
	case s_return:
		if (s->u_return.e)
			expr_code(s->u_return.e,1,d,empty);
		else
			frame_set(empty,d,in);

		if (d) {
			if (s->u_return.e) oprintf("exch ");
			oprintf("not exit");
		} else if (c) 
			oprintf("false exit");
		else
			oprintf("exit ");
		break;
	case s_loop:
		cont = stat_may_return(s);
		oprintf("{");
		code_loop(s->u_loop.b,in,in,nxt,cont,d);
		oprintf("}loop ");
		if (cont) {
			if (d)
				oprintf("dup not{exit}if ");
			else if (c)
				oprintf("not{false exit}if ");
			else
				oprintf("not{exit}if ");
		}
		break;
	case s_exit:
		frame_set(xit,d,in);
		if ((!d) && c) oprintf("true ");
		oprintf("exit ");
		return;
	case s_forall:
		cont = stat_may_return(s);
		in = s->u_forall.b->input;
		if (s->u_forall.key) in = frame_sub(s->u_forall.key,in);
		if (s->u_forall.val) in = frame_sub(s->u_forall.val,in);
		in = or(nxt,in);

		expr_code(s->u_forall.e,1,d,in);

		if ((!d) && cont) oprintf("true exch ");
		oprintf("{");

		depth = (s->u_forall.e->type->real->flags & 
				(t_dict|t_inst)) ? 2 : 1;
		f = in;
		if (cont) depth++;
		if (d) depth++;

		if (s->u_forall.val)
			f = frame_put(s->u_forall.val,
				s->u_forall.b->input,depth,f);
		else 
			oprintf("pop ");
		depth--;

		if (s->u_forall.e->type->real->flags & (t_dict|t_inst)) {
			if (s->u_forall.key)
				f = frame_put(s->u_forall.key,
					s->u_forall.b->input,depth,f);
			else 
				oprintf("pop ");
		}

		code_loop(s->u_forall.b,f,in,in,cont,cont?1:d);
		oprintf("}forall ");
		if (cont) {
			if (d)
				oprintf("dup not{exit}if ");
			else if (c)
				oprintf("not{false exit}if ");
			else
				oprintf("not{exit}if ");
		}
		nxt = in;
		break;
	case s_for:
		cont = stat_may_return(s);
		rep = (!in(s->u_for.b->input,s->u_for.id->offset)) &&
		      (s->u_for.id->id.type->real->flags == t_int) &&
		      ((s->u_for.inc == 1) || (s->u_for.inc == -1));

		if ((!d) && cont) oprintf("true ");

		in = frame_get(s->u_for.id,s->u_for.limit->input,
				d + (cont?1:0),in);
		in = s->u_for.b->input;
		if (s->u_for.id) in = frame_sub(s->u_for.id,in);
		in = or(nxt,in);

		if (rep) {
			expr_code(s->u_for.limit,1,d + (cont?2:1),in);
			if (s->u_for.inc > 0)
				oprintf("exch ");
			oprintf("sub 1 add 0 max");
		} else {
			oprintf("%g ",s->u_for.inc);
			expr_code(s->u_for.limit,1,d + (cont?3:2),in);
		}
		f = in;

		oprintf("{");
		if (!rep) 
			f = frame_put(s->u_for.id,s->u_for.b->input,
				d+1+(cont?1:0),f);

		code_loop(s->u_for.b,f,in,in,cont,cont?1:d);
		if (rep)
			oprintf("}repeat ");
		else
			oprintf("}for ");
		if (cont) {
			if (d)
				oprintf("dup not{exit}if ");
			else if (c)
				oprintf("not{false exit}if ");
			else
				oprintf("not{exit}if ");
		}
		nxt = in;
		break;
	case s_switch:
		f = s->u_switch.first->s->input;

		begin_output();
		for (n = 0, b = s->u_switch.last ; b ; b = b->prev, n++);
		oprintf("/%s %d dict dup begin ",
			switch_dict_name(s->u_switch.nr),n);
		for (b = s->u_switch.last ; b ; b = b->prev) {
			switch_case_label(b->e,2);
			if (b->s->u_stat.first->flags == s_cont)
				switch_case_get(b->s->u_stat.first->u_cont.e,0);
			else {
				oprintf("{");
				code_loop(b->s,f,out,xit,c,d);
				oprintf("}");
			}
			oprintf("def ");
		}
		oprintf("end def ");
		end_output(1);

		oprintf("//%s ",switch_dict_name(s->u_switch.nr));
		expr_code(s->u_switch.e,1,d+1,f);
		oprintf("2 copy known ");
		if (s->u_switch.def) {
			oprintf("not {pop ");
			switch_case_label(0,0);
			oprintf("} if get exec ");
		} else {
			oprintf("{get exec} {pop pop ");
			frame_set(nxt,d,f);
			oprintf("} ifelse ");
		}
		break;
	case s_break:
		/*frame_set(out,d,in);*/
		return;
	case s_cont:
		switch_case_get(s->u_cont.e,s->u_cont.nr);
		oprintf("exec ");
		return;
	}
	code_loop(s->next,nxt,out,xit,c,d);
}

/****************************************************************************
 * Generate code in the main body of a function.
 */

static void code_body(stat *s, frame in, frame out, int c)
{
	int depth, cont = 0, n, rep;
	branch *b;
	frame f, nxt;

	if (!s) {
		frame_set(out,0,in);
		if (c) oprintf("true ");
		return;
	}

	frame_set(s->input,0,in);
	in = s->input;
	nxt = s->next ? s->next->input : out;
	db(s,in,0);

	switch (s->flags) {
	case s_stat:
		code_body(s->u_stat.first,in,nxt,c);
		return;
	case s_if:
		cont = stat_may_return(s);
		f = or(s->u_if.t->input,s->u_if.f->input);
		expr_code(s->u_expr.e,1,0,f);
		oprintf("{");
		code_body(s->u_if.t,f,nxt,cont);
		oprintf("}{");
		code_body(s->u_if.f,f,nxt,cont);
		oprintf("}ifelse ");
		if (cont) {
			oprintf("{");
			code_body(s->next,nxt,out,c);
			oprintf("}");
			if (c)
				oprintf("{false}ifelse ");
			else
				oprintf("if ");
			return;
		}
		break;
	case s_expr:
		if (s->u_expr.e)
			expr_code(s->u_expr.e,0,0,nxt);
		break;
	case s_return:
		if (s->u_return.e)
			expr_code(s->u_return.e,1,0,empty);
		else
			frame_set(empty,0,in);
		if (c) oprintf("false ");
		return;
	case s_loop:
		cont = stat_may_return(s);
		oprintf("{");
		code_loop(s->u_loop.b,in,in,nxt,cont,0);
		oprintf("}loop ");
		break;
	case s_forall:
		cont = stat_may_return(s);
		in = s->u_forall.b->input;
		if (s->u_forall.key) in = frame_sub(s->u_forall.key,in);
		if (s->u_forall.val) in = frame_sub(s->u_forall.val,in);
		in = or(nxt,in);

		expr_code(s->u_forall.e,1,0,in);

		f = in;
		if (cont) oprintf("true exch");
		oprintf("{");

		depth = (s->u_forall.e->type->real->flags 
				& (t_dict|t_inst)) ? 2 : 1;
		if (cont) depth++;

		if (s->u_forall.val)
			f = frame_put(s->u_forall.val,
				s->u_forall.b->input,depth,f);
		else 
			oprintf("pop ");
		depth--;

		if (s->u_forall.e->type->real->flags & (t_dict|t_inst)) {
			if (s->u_forall.key)
				f = frame_put(s->u_forall.key,
					s->u_forall.b->input,depth,f);
			else 
				oprintf("pop ");
		}

		code_loop(s->u_forall.b,f,in,in,cont,cont?1:0);
		oprintf("}forall ");
		nxt = in;
		break;
	case s_for:
		cont = stat_may_return(s);
		rep = (!in(s->u_for.b->input,s->u_for.id->offset)) &&
		      (s->u_for.id->id.type->real->flags == t_int) &&
		      ((s->u_for.inc == 1) || (s->u_for.inc == -1));

		if (cont) oprintf("true ");

		in = frame_get(s->u_for.id,s->u_for.limit->input,cont?1:0,in);
		in = s->u_for.b->input;
		if (s->u_for.id) in = frame_sub(s->u_for.id,in);
		in = or(nxt,in);

		if (rep) {
			expr_code(s->u_for.limit,1,cont?2:1,in);
			if (s->u_for.inc > 0)
				oprintf("exch ");
			oprintf("sub 1 add 0 max");
		} else {
			oprintf("%g ",s->u_for.inc);
			expr_code(s->u_for.limit,1,cont?3:2,in);
		}
		f = in;

		oprintf("{");
		if (!rep) 
			f = frame_put(s->u_for.id,s->u_for.b->input,1,f);

		code_loop(s->u_for.b,f,in,in,cont,cont?1:0);
		if (rep)
			oprintf("}repeat ");
		else
			oprintf("}for ");
		nxt = in;
		break;
	case s_switch:
		cont = stat_may_return(s);
		f = s->u_switch.first->s->input;

		begin_output();
		for (n = 0, b = s->u_switch.last ; b ; b = b->prev, n++);
		oprintf("/%s %d dict dup begin ",
			switch_dict_name(s->u_switch.nr),n);
		for (b = s->u_switch.last ; b ; b = b->prev) {
			switch_case_label(b->e,2);
			if (b->s->u_stat.first->flags == s_cont)
				switch_case_get(b->s->u_stat.first->u_cont.e,0);
			else {
				oprintf("{");
				code_body(b->s,f,out,cont);
				oprintf("}");
			}
			oprintf("def ");
		}
		oprintf("end def ");
		end_output(1);

		oprintf("//%s ",switch_dict_name(s->u_switch.nr));
		expr_code(s->u_switch.e,1,1,f);
		oprintf("2 copy known ");
		if (s->u_switch.def) {
			oprintf("not {pop ");
			switch_case_label(0,0);
			oprintf("} if get exec ");
		} else {
			oprintf("{get exec} {pop pop ");
			frame_set(nxt,0,f);
			if (cont) oprintf("true ");
			oprintf("} ifelse ");
		}
		break;
	case s_break:
		/*frame_set(out,0,in);*/
		if (c) oprintf("true ");
		return;
	case s_cont:
		switch_case_get(s->u_cont.e,s->u_cont.nr);
		oprintf("exec ");
		return;
	}
	if (cont) {
		oprintf("{");
		code_body(s->next,nxt,out,c);
		oprintf("}");
		if (c)
			oprintf("{false}ifelse ");
		else
			oprintf("if ");
		return;
	}
	if (!s->dead)
		code_body(s->next,nxt,out,c);
}

void stat_code(stat *s, frame in)
{
	code_body(s,in,empty,0);
}
