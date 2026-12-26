#ifndef _ps_
#define _ps_

/****************************************************************************
 * File:   incl/ps.h
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * A data structure to contain PostScript code.
 */

enum {
	p_num		=	00001,
	p_str		=	00002,
	p_name		=	00004,
	p_mark		=	00010,
	p_bool		=	00020,
	p_null		=	00040,
	p_proc		=	00100,
	p_op		=	00200,
	p_xname		=	00400,
	p_comment	=	01000,
	p_bypass	=	02000,

	p_const		=	p_num|p_name|p_mark|p_bool|p_null,
	p_constant	=	p_const|p_str|p_proc

};

typedef struct postscript postscript;

struct postscript {
	int		flags;
	postscript	*next;

	union {
		struct {
			name	*nm;
			int	nr;
			short	arg[2];
		} op;
		struct {
			int	len;
			char	*data;
		} str;
		name		*nm;
		double		num;
		postscript	*proc;
	} u;
};

/* fields of the postscript data structure */
#define op0(p)		((p)->u.op.arg[0])
#define op1(p)		((p)->u.op.arg[1])

#define is(p,f)		((p) && ((p)->flags & (f)))
#define is_op(p,o)	(is(p,p_op) && ((p)->u.op.nr == (o)))
#define is_num(p,n)	(is(p,p_num) && ((p)->u.num == (n)))
#define is_const(p)	is(p,p_const)
#define is_constant(p)	is(p,p_constant)

#define is_macro_name(nm)	((nm[0] == '/') && (nm[1] == '/'))

/* creating postscript elements */
extern postscript *ps;

#define ps_num(n)	(ps_new(p_num), ps->u.num = (n))
#define ps_bool(n)	(ps_new(p_bool), ps->u.num = (n)?1:0)
#define ps_mark()	(ps_new(p_mark))
#define ps_null()	(ps_new(p_null))
#define ps_name(n)	(ps_new(p_name), ps->u.nm = (n))
#define ps_xname0(n)	(ps_new(p_xname), ps->u.nm = (n))
#define ps_proc(p)	(ps_new(p_proc), ps->u.proc = (p))

extern void ps_new(int flags);
extern void ps_begin_xarray();
extern void ps_end_xarray();
extern void ps_comment(int len, char *data);
extern void ps_bypass(int len, char *data);
extern void ps_xname(name *nm);
extern void ps_str(int len, char *data);
extern void ps_op(char *nm, int op);

/* manipulating the postscript list */
extern void ps_append(postscript *p);
extern int ps_depth();
extern postscript *ps_first();

/* from del.c */
extern void ps_rm(int n);
extern void ps_del(postscript *p);

/* from exec.c */
extern void ps_exec0(postscript *p);

/* from cpy.c */
extern postscript *ps_cpy(postscript *p);

/* from cmp.c */
extern int ps_cmp(postscript *p, postscript *q);

/* from  scan.l */
extern void ps_input();

/* from out.c */
extern void ps_nl();
extern void ps_output();
extern int valid_ps_name(char *str, int len);

#endif
