#include <util.h>
#include <ident.h>
#include <struct.h>
#include <context.h>
#include <typedef.h>
#include <func.h>

/****************************************************************************
 * File:   incl/ident.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Manage identifiers.
 */

/*********************************************************************
 * Compare two identifier declarations.
 * Result:
 *	id_same:		They are the same
 *	id_similar:		They are similar (legal redeclaration)
 *	id_different:		They are different
 *	id_argc_wrong:		Different number of arguments
 *	id_arg_wrong:		Different argument type
 *	id_result_wrong:	Different result type
 */

cmp_ident_result cmp_ident(ident id1, ident id2)
{
	int i;

	if ((id1.type->flags & t_func) != (id2.type->flags & t_func))
		return id_different;
	if (id1.argc != id2.argc)
		return id_argc_wrong;
	if ((id1.type->flags & t_func) && (id2.type->flags & t_func)) {
		/* compare functions */
		for (i = 0 ; i < id1.argc ; i++)
			if (cmp_texpr(id1.argv[i].type->real,
					id2.argv[i].type->real) != t_same)
				return id_arg_wrong;
	}
	switch (match_texpr(id1.result->real,id2.result->real)) {
	case t_same:
		return id_same;
	case t_similar:
		return id_similar;
	default:
		return id_result_wrong;
	}
}

/*********************************************************************
 * Set the arguments of an identifier.
 * This means that any 'struct' arguments must be expanded.
 */

void set_ident_args(ident *id, int argc, ident *argv)
{
	int i, j, n;
	structure *s;

	/* count the real number of arguments */
	for (n = i = 0 ; i < argc ; i++)
		if (argv[i].type->real->flags == t_struct) {
			if ((s = find_struct(argv[i].type->real->u_struct)) != 0)
				n += s->nr;
			else
				report(id->p,241,argv[i].type->real->u_struct);
		} else if (argv[i].type->real->flags & (t_void|t_func|t_class))
			report(id->p,242,i+1);
		else
			n++;

	/* create  the real argument list */
	id->argc = n;
	id->argv = NEW(ident,id->argc);
	for (n = i = 0 ; i < argc ; i++)
		if (argv[i].type->real->flags == t_struct) {
			if ((s = find_struct(argv[i].type->real->u_struct)) != 0) {
				for (j = 0 ; j < s->nr ; j++) {
					id->argv[n] = s->field[j];
					id->argv[n++].nm = 0;
				}
			}
		} else if (!(argv[i].type->real->flags & (t_void|t_func|t_class)))
			id->argv[n++] = argv[i];

	id->type = texpr_func(id->result,id->argc,id->argv);
}

/*********************************************************************
 * Find an identifier 
 */

identifier *find_ident(name *nm)
{
	register identifier *id;
	register context *p;

	for (p = ctx ; p ; p = p->next)
		if ((id = find_nmhash(p->ident_index,nm)) != 0)
			return id;
	return 0;
}

/*********************************************************************
 * Declare an operator.
 */

identifier *declare_operator(ident id, expr *val)
{
	identifier *prev, *p;

	if ((prev = find_ident(id.nm)) && (!prev->operator)) {
		report(id.p,226,id.nm);
		report(prev->id.p,225,id.nm);
		del_expr(val);
		return 0;
	}
	if (val && (val->flags != e_string)) {
		report(id.p,202);
		del_expr(val);
		return 0;
	}
	p = NEW(identifier,1);
	p->id = id;
	p->collision = prev;
	p->storage = store_global;
	p->operator = 1;
	p->macro = val ? val->u_string : 0;
	p->next = ctx->idents;
	ctx->idents = p;
	add_nmhash(ctx->ident_index,id.nm,p);
	return p;
}

/*********************************************************************
 * Declare an identifier
 */

identifier *declare_id(storage_type sc, ident id)
{
	identifier *prev = 0, *p = 0;
	structure *s = 0;

	switch (id.type->real->flags) {
	case t_void:
		report(id.p,243,id.nm);
		goto fail;
	case t_class:
		report(id.p,311,id.nm,id.type->real->u_class,
				id.type->real->u_class);
		goto fail;
	case t_struct:
		switch (ctx->mode) {
		case ctx_local:
		case ctx_method:
			if (!(s = find_struct(id.type->real->u_struct))) {
				report(id.p,241,id.type->real->u_struct);
				goto fail;
			}
			break;
		default:
			report(id.p,244,id.nm,id.type->real->u_struct);
			goto fail;
		}
	}
	if ((prev = find_ident(id.nm)) != 0) {
		if (prev->operator) {
			report(id.p,245,id.nm);
			goto wrong;
		}
		if ((prev->storage != store_local) && (sc == store_local)) {
			switch (prev->storage) {
			case store_class:
			case store_static:
				report(id.p,254,id.nm); break;
			case store_local:
				report(id.p,253,id.nm); break;
			case store_global:
				report(id.p,251,id.nm); break;
			}
		}
		if (prev->storage != sc) {
			report(id.p,226,id.nm);
			goto wrong;
		}
	}
	if ((p = find_nmhash(ctx->ident_index,id.nm)) != 0) {
		switch (cmp_ident(p->id,id)) {
		case id_same:
			break;
		case id_argc_wrong:
			report(id.p,222,id.nm);
			goto wrong;
		case id_arg_wrong:
			report(id.p,223,id.nm);
			goto wrong;
		case id_result_wrong:
			report(id.p,224,id.nm);
			goto wrong;
		case id_similar:
		case id_different:
			report(id.p,221,id.nm);
			goto wrong;
		}
	} else {
		p = NEW(identifier,1);
		p->id = id;
		p->collision = 0;
		p->storage = sc;
		p->next = ctx->idents;
		ctx->idents = p;
		add_nmhash(ctx->ident_index,id.nm,p);
	}
	return p;

wrong:
	if (p) 
		report(prev->id.p,225,prev->id.nm);
	else if (prev) 
		report(prev->id.p,225,prev->id.nm);
fail:
	return 0;
}

/*********************************************************************
 * Define an identifier
 */

identifier *define_id(storage_type sc, ident id)
{
	identifier *p;


	if (!(p = declare_id(sc,id)))
		return 0;
	if (p->defined) {
		report(id.p,246,id.nm);
		report(p->id.p,247,p->id.nm);
		return 0;
	} 
	p->defined = 1;
	if (p->storage == store_local) {
		p->offset = ctx->offset;
		if (p->id.type->real->flags & t_struct) {
			structure *s = find_struct(p->id.type->real->u_struct);
			identifier **q = &p->collision;
			int i;
			ident f;
			char buf[64];

			for (f = p->id, i = 0 ; i < s->nr ; i++) {
				sprintf(buf,"%s.%s",id.nm,s->field[i].nm);
				f.nm = str2name(buf);
				f.result = f.type = s->field[i].type;
				/* offset incremented by define_id */
				if ((*q = define_id(store_local,f)) != 0)
					q = &(*q)->collision;
				else
					report(id.p,280,f.nm);
			}
		} else
			ctx->offset++;
	}
	return p;
}

/*********************************************************************
 * Declare an identifier
 */

stat *declare_ident(declaration_type decl, ident id, expr *val)
{
	identifier *p;
	storage_type sc = store_global;

	switch (decl) {
	case decl_operator:
		declare_operator(id,val);
		return stat_empty(id.p);
	case decl_typedef:
		if (val) {
			report(id.p,202);
			goto fail;
		}
		define_tdef(id);
		return stat_empty(id.p);
	case decl_static:
		if (ctx->mode != ctx_class) {
			report(id.p,226,id.nm);
			goto fail;
		}
		if (id.type->real->flags == t_func) {
			report(id.p,226,id.nm);
			goto fail;
		}
		sc = store_static;
		break;
	case decl_normal:
		if (id.type->real->flags == t_func)
			decl = decl_extern;
		else {
			switch (ctx->mode) {
			case ctx_class:
				sc = store_class; break;
			case ctx_local:
			case ctx_method:
				sc = store_local; break;
			case ctx_global:
				sc = store_global; break;
			}
			break;
		}
	case decl_extern:
		switch (ctx->mode) {
		case ctx_class:
			sc = store_class; break;
		case ctx_local:
		case ctx_method:
		case ctx_global:
			sc = store_global; break;
		}
	}
	if ((ctx->mode == ctx_class) && (!ctx->classdef))
		decl = decl_extern;


	if (decl == decl_extern) {
		if (!(p = declare_id(sc,id)))
			goto fail;
		if (val) {
			report(id.p,202);
			del_expr(val);
		}
		return stat_empty(id.p);
	}
	if (!(p = define_id(sc,id)))
		goto fail;

	if (p->storage == store_local) {
		if (val)
			return stat_expr(id.p,expr_assign(expr_id(p),val));
	} else {
		begin_output();
		oprintf("%L ",p->id.nm);
		if (val)
			expr_code(expr_cast_implicit(id.type,val),1,0,empty);
		else
			oprintf("null ");
		oprintf("def ");
		end_output(0);
	}

fail:
	del_expr(val);
	return stat_empty(id.p);
}

/*********************************************************************
 * Destroy a list of identifiers
 */

void destroy_idents(identifier *id)
{
	identifier *p;

	while ((p = id) != 0) {
		id = p->next;
		DELETE(id);
	}
}

#ifdef DEBUG
/*********************************************************************
 * print a list of identifiers
 */

void list_idents(FILE *fp, identifier *p)
{
	int i;

	if (p) {
		list_idents(fp,p->next);
		if (p->operator)
			fprintf(fp,"operator ");
		if (!p->defined)
			fprintf(fp,"extern ");

		switch (p->storage) {
		case store_local:
			fprintf(fp,"local %d ",p->offset); break;
		case store_class:
		case store_static:
			fprintf(fp,"class "); break;
		case store_global:
			break;
		}
		fprintf(fp,"/* %s */ ",texpr_str(p->id.type->real,0));
		fprintf(fp,"%s",texpr_str(p->id.result,p->id.nm));
		if (p->id.type->flags == t_func) {
			fprintf(fp,"(");
			for (i = 0 ; i < p->id.argc ; i++) {
				if (i) fprintf(fp,",");
				fprintf(fp,"%s",texpr_str(p->id.argv[i].type,
						p->id.argv[i].nm));
			}
				
			fprintf(fp,")");
		}
		if (p->macro)
			fprintf(fp," = \"%s\"",p->macro);
		fprintf(fp,";\n");
	}
}
#endif
