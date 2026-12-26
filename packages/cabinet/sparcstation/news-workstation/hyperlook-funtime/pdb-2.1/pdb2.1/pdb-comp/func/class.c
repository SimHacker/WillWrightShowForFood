#include <util.h>
#include <func.h>
#include <context.h>
#include <class.h>
#include <expr.h>

/****************************************************************************
 * File:   func/class.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Top level code generation for TNT classes.
 */

/****************************************************************************
 * Add a method to class using ::
 */

static class *method_class = 0;
static ident method_id;

void begin_method(ident c, ident id, int argc, struct ident *argv)
{
	int i;

	if (!(method_class = find_class(c.nm))) {
		report(c.p,303,c.nm);
		begin_func(id,argc,argv);
		return;
	}

	for (i = 0 ; i < method_class->nrparents ; i++)
		push_context(&method_class->parent[i]->ctx);
	push_context(&method_class->ctx);
	ctx->classdef = 1;
	define_id(store_class,id);
	begin_func(id,argc,argv);
	method_id = id;
}

void end_method(struct stat *s)
{
	int i;

	end_func(s);
	if (method_class) {
		ctx->classdef = 0;
		for (i = 0 ; i <= method_class->nrparents ; i++)
			pop_context();
		method_id.argc = 0;
		method_id.type = method_id.result = &te_any;
		define_id(store_global,method_id);
	}
}

/****************************************************************************
 * Define/Declare a class
 */

void begin_class(int mode, pos p, name *nm, int nr, name **supers)
{
	static nrstatic = 0;
	class *c = class_new(p,nm,nr,supers);
	int i;
	char buf[128], *s;

	if (!(c = class_new(p,nm,nr,supers)))
		return;

	for (i = 0 ; i < c->nrparents ; i++)
		push_context(&c->parent[i]->ctx);

	push_context(&c->ctx);

	switch (mode) {
	default: report(p,226,nm);
	case decl_extern: return;
	case decl_static:
		if (nrstatic++) report(p,318,nm);
		strcpy(buf,p.file);
		for (s = buf + strlen(buf) ; (s > buf) && (*s != '.') ; s--);
		if (*s == '.') {
			*s = '\0';
			if (s > buf) s--;
		}
		for (; (s > buf) && (*s != '/') ; s--);
		if ((s >= buf) && (*s == '/')) s++;
		if (str2name(s) != nm)
			report(p,319,nm,s);
	case decl_normal: break;
	}

	if (c->classvar) 
		c->classvar->defined = 1;

	if (mode != decl_static) {
		ctx->classdef = 1;
		oprintf("%L ",c->id.nm);
		if (c->nrsupers == 1)
			oprintf("%X ",c->super[0]->id.nm);
		else {
			oprintf("[ ");
			for (i = 0 ; i < c->nrsupers ; i++)
				oprintf("%X ",c->super[i]->id.nm);
			oprintf("] ");
		}
	} else {
		ctx->classdef = 2;
		if (c->nrsupers == 1)
			oprintf("%L FindBaseClass ",c->super[0]->id.nm);
		else {
			oprintf("[ ");
			for (i = 0 ; i < c->nrsupers ; i++)
				oprintf("%L FindBaseClass ",c->super[i]->id.nm);
			oprintf("] ");
		}
	}

	oprintf("nulldict classbegin ");
}

void end_class()
{
	int i;
	class *c = (class *)ctx;

	switch (ctx->classdef) {
	case 1:
		oprintf("classend def "); break;
	case 2:
		oprintf("classend " ); break;
	}

	ctx->classdef = 0;
	for (i = 0 ; i <= c->nrparents ; i++)
		pop_context();

}
