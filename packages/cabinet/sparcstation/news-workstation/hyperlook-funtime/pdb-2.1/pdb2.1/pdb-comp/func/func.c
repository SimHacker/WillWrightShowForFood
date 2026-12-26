#include <util.h>
#include <stat.h>
#include <ident.h>
#include <struct.h>
#include <context.h>
#include <func.h>
#include <class.h>

/****************************************************************************
 * File:   func/func.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Generate entry and exit code for functions.
 * No code is generated if an error occurs within the function.
 */

static int nrerr;

/****************************************************************************
 * Output a comment line describing the arguments/results
 */

static void func_args_comment(ident id)
{
	int n;
	structure *s;

	oprintf("%% ");
	for (n = 0 ; n < id.argc ; n++)
		oprintf("%s ",texpr_str(id.argv[n].type->real,0));

	if (id.result->real->flags & t_void)
		oprintf("--\n");
	else if ((id.result->real->flags & t_struct) &&
		 (s = find_struct(id.result->real->u_struct))) {
		oprintf("--");
		for (n = 0 ; n < s->nr ; n++)
			oprintf(" %s",texpr_str(s->field[n].type->real,0));
		oprintf("\n");
	} else
		oprintf("-- %s\n",texpr_str(id.result->real,0));
}

/****************************************************************************
 * Compute data flow for the function.
 */

void func_flow(stat *s)
{
	identifier *id, *p;
	frame f;

	f = stat_flow(s);
	for (id = ctx->idents ; id ; id = id->next)
		if (id->id.type->real->flags & t_struct) {
			for (p = id->collision ; p && (!p->used) ; 
				p = p->collision);
			if (p)
				id->used = 1;
			for (p = id->collision ; p ; p = p->collision)
				p->used = 1;
		}

	for (id = ctx->idents ; id ; id = id->next) {
		if ((id->storage == store_local) &&
		    (id->offset >= ctx->func.argc)) {
			if (in(f,id->offset))
				report(id->id.p,237,id->id.nm);
			if (!id->used)
				report(id->id.p,238,id->id.nm);
		}
	}
}

/****************************************************************************
 * Begin function
 */

void begin_func(ident id, int argc, ident *argv)
{
	int i;

	nrerr = nrerrors;
	if ((ctx->mode == ctx_class) && (!ctx->classdef))
		report(id.p,316,id.nm);

	ctx->offset = 0;
	push_context(new_context(ctx_local));
	if (ctx->next->mode == ctx_class) {
		ctx->mode = ctx_method;
		ctx->self = (class *)ctx->next;
	}
	inputfunc = id.nm;
	inputfuncfile = id.p.file;
	ctx->func = id;
	for (i = 0 ; i < argc ; i++) {
		if (!argv[i].nm) {
			char buf[32];
			sprintf(buf,"$arg%d",i);
			argv[i].nm = str2name(buf);
		}
		define_id(store_local,argv[i]);
	}
}

/****************************************************************************
 * End function
 */

void end_func(stat *s)
{
	if (nrerr != nrerrors)
		goto cleanup;
	if (!s->dead) {
		if (ctx->func.result->real->flags & t_void)
			s = stat_cat(s,stat_return(HERE,ctx->func.result,0));
		else {
			report(HERE,239,texpr_str(ctx->func.result->real,0));
			s = stat_cat(s,stat_return(HERE,
				ctx->func.result,expr_null()));
		}
	}
	if (ctx->offset >= FRAMESIZE)
		report(HERE,240,ctx->offset,FRAMESIZE);

	remove_breaks(s);
	if (rmreturn) remove_returns(s);

	if (nrerr == nrerrors)
		func_flow(s);

#ifdef DEBUG
	if (verbose) {
		list_context(stderr,1);
		print_stat(stderr,s);
	}
#endif

	if (nrerr == nrerrors) {
		frame f = first_frame(ctx->func.argc);

		begin_output();
		oprintf("%L{",ctx->func.nm);
		func_args_comment(ctx->func);
		stat_code(s,f);
		oprintf("} def ");
		end_output(0);
	}

cleanup:
	del_stat(s);
	delete_context(pop_context());
	inputfunc = 0;
	inputfuncfile = 0;
}
