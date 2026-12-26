#ifndef _stat_
#define _stat_

/****************************************************************************
 * File:   incl/stat.h
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * A data structure for statements.
 */

#include <expr.h>

#define u_stat		u.ustat
#define u_if		u.uif
#define u_expr		u.uexpr
#define u_return	u.ureturn
#define u_loop		u.uloop
#define u_forall	u.uforall
#define u_switch	u.uswitch
#define u_cont		u.ucont
#define u_for		u.ufor

enum {
	s_stat		= 000001,
	s_expr		= 000002,
	s_if		= 000004,
	s_loop		= 000010,
	s_exit		= 000020,
	s_return	= 000040,
	s_forall	= 000100,
	s_switch	= 000200,
	s_break		= 000400,
	s_cont		= 001000,
	s_for		= 002000
};

typedef struct branch branch;
typedef struct stat stat;

struct branch {
	pos	p;
	expr	*e;
	stat	*s;
	branch	*prev;
	branch	*next;
};

struct stat {
	int		flags:15;
	int		dead:1;
	int		contains:16;
	pos		p;
	frame		input;
	stat		*next;
	union {
		struct {
			expr		*c;
			stat		*t;
			stat		*f;
		} uif;
		struct {
			expr		*e;
		} uexpr;
		struct {
			stat		*b;
		} uloop;
		struct {
			expr		*e;
		} ureturn;
		struct {
			stat		*first;
			stat		*last;
		} ustat;
		struct {
			identifier	*key;
			identifier	*val;
			expr		*e;
			stat		*b;
		} uforall;
		struct {
			int		nr;
			expr		*e;
			branch		*first;
			branch		*last;
			branch		*def;
		} uswitch;
		struct {
			int		nr;
			expr		*e;
		} ucont;
		struct {
			identifier	*id;
			double		inc;
			expr		*limit;
			stat		*b;
		} ufor;
	} u;
};

#define stat_contains(s,f)	((s)->contains & (f))
#define stat_returns(s)		stat_contains(s,s_return)
#define stat_breaks(s)		stat_contains(s,s_break)
#define stat_exits(s)		stat_contains(s,s_exit)
#define stat_dead(s)		((s)->dead && (!stat_breaks(s)))
#define stat_may_return(s)	((!stat_dead(s)) && stat_returns(s))

#define stat_concat(s1,s2)	stat_cat0(s1,s2,1)
#define stat_cat(s1,s2)		stat_cat0(s1,s2,0)

#define stat_empty(p)		stat_stat(0)
#define stat_while(p,c,s)		\
	stat_loop(p,stat_cat(stat_if(p,c,stat_empty(p),stat_exit(p)),s))
#define stat_do_while(p,c,s)	\
	stat_loop(p,stat_cat(s,stat_if(p,c,stat_empty(p),stat_exit(p))))
#define stat_for(p,e1,e2,e3,s)	\
	stat_cat(stat_expr(p,e1),\
		stat_loop(p,stat_if(p,e2,\
			stat_cat(s,stat_expr(p,e3)),\
			stat_exit(p))))

extern stat *stat_stat(stat *s);
extern stat *stat_cat0(stat *s1, stat *s2,int warn);
extern stat *stat_if(pos p, expr *c, stat *t, stat *f);
extern stat *stat_loop(pos p, stat *s);
extern stat *stat_exit(pos p);
extern stat *stat_expr(pos p, expr *e);
extern stat *stat_return(pos p, texpr *t, expr *e);
extern stat *stat_forall(pos p, name *key, name *val, expr *e, stat *b);
extern stat *stat_break(pos p);
extern stat *stat_switch(pos p, expr *e, branch *b);
extern branch *stat_branch(pos p, texpr *t, expr *e, stat *s);

extern void del_stat(stat *s);

extern frame stat_flow(stat *s);
extern void stat_code(stat *s, frame f);
extern stat *stat_copy(stat *s);
extern branch *find_branch(branch *b, expr *e);
extern void remove_breaks(stat *s);
extern void remove_returns(stat *s);
extern int stat_cost(stat *s);
extern id_usage stat_use(stat *s, identifier *id);
extern int stat_for_loop(stat *s, frame out);

#ifdef DEBUG
extern void print_stat(FILE *fp, stat *s);
#endif

#endif
