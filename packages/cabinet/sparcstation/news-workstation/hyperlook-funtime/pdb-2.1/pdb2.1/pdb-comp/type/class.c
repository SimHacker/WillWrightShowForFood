#include <util.h>
#include <class.h>
#include <context.h>
#include <typedef.h>
#include <ident.h>

/****************************************************************************
 * File:   type/class.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * The 'class' datastructure contains the description of a class.
 * The semantics are the same as the TNT classes. 
 * The 'new' method is the only exceptional class method. If it is
 * not declared its declaration is derived from the NewInit and
 * NewObject methods. See find_class_member below.
 */

name *nm_new = 0;
name *nm_self = 0;
name *nm_super = 0;
name *nm_NewInit = 0;
name *nm_NewObject = 0;

/****************************************************************************
 * Find a class
 */

class *find_class(name *nm)
{
	register class *s;
	register context *p;

	for (p = ctx ; p ; p = p->next)
		if ((s = find_nmhash(p->class_index,nm)) != 0)
			return s;
	return 0;
}

/****************************************************************************
 * Find a member of a class
 */

identifier *find_member(register class *c, register name *nm)
{
	identifier *id;

	if ((id = find_nmhash(c->ctx.ident_index,nm)) != 0)
		return id;
	return 0;
}

/****************************************************************************
 * Find a member of a class or any of its parents
 */

identifier *find_class_member(register class *c, register name *nm)
{
	register int i;
	register identifier *id;

	if ((id = find_member(c,nm)) != 0)
		return id;

	if (nm == nm_new) {
		identifier *init;
		identifier *object;
		ident id, *argv = 0;
		int n1 = 0;
		int n2 = 0;

		/* declare 'new' now */
		id.p = HERE;

		push_context(&c->ctx);

		/* find NewInit */
		if ((init = find_class_member(c,nm_NewInit)) == 0) {
			id.type = id.result = &te_void;
			id.nm = nm_NewInit;
			set_ident_args(&id,0,argv);
			init = declare_id(store_class,id);
		}

		/* find NewObject */
		if ((object = find_class_member(c,nm_NewObject)) == 0) {
			id.type = id.result = texpr_ptr(c->id.type);
			id.nm = nm_NewObject;
			set_ident_args(&id,0,argv);
			object = declare_id(store_class,id);
		}

		if (init) n1 = init->id.argc;
		if (object) n2 = object->id.argc;

		/* new = NewInit + NewObject */
		argv = NEW(ident,n1+n2);
		id.result = texpr_ptr(c->id.type);
		id.nm = nm_new;
		for (i = 0 ; i < n1 ; i++)
			argv[i] = init->id.argv[i];
		for (i = 0 ; i < n2 ; i++)
			argv[n1 + i] = object->id.argv[i];
		set_ident_args(&id,n1+n2,argv);
		DELETE(argv);
		declare_id(store_class,id);
		pop_context();
		return find_member(c,nm);
	}

	for (i = c->nrparents-1 ; i >= 0 ; i--)
		if ((id = find_member(c->parent[i],nm)) != 0)
			return id;
	return 0;
}

/****************************************************************************
 * Find the super class in which method 'nm' is defined an return
 * its type. This is used for super send. 
 */
texpr *find_super_class_type(register class *c, register name *nm)
{
	register int i;

	for (i = c->nrparents-1 ; i >= 0 ; i--)
		if (find_member(c->parent[i],nm))
			return texpr_ptr(texpr_class(c->parent[i]->id.nm));
	return 0;
}

/****************************************************************************
 * Find the class in which a static member is defined
 */

class *find_static_class(register class *c, register name *nm)
{
	register int i;

	if (find_member(c,nm))
		return c;

	for (i = c->nrparents-1 ; i >= 0 ; i--)
		if (find_member(c->parent[i],nm))
			return c->parent[i];
	return 0;
}

/****************************************************************************
 * Given the supers of a class, create the parent array. The algorithm
 * used here should be the same as the one used in 'class.ps' in the
 * NeWS source.
 * This is the only routine which uses the 'nextparent' field.
 */

static void shuffle(class *c)
{
	class *first, *last, **current, *a, *b, *p;
	int i, j, n;

	switch (n = c->nrsupers) {
	case 1:
		c->nrparents = c->super[0]->nrparents+1;
		c->parent = NEW(class *,c->nrparents);
		if (c->nrparents > 1)
			copybytes(c->parent,c->super[0]->parent,
				(c->nrparents-1) * sizeof(class *));
		c->parent[c->nrparents-1] = c->super[0];
	case 0:
		return;
	}

	first = c->super[n-1];
	for(i = 1 ;  i < n ; i++)
		c->super[i]->nextparent = c->super[i-1];
	c->super[0]->nextparent = 0;

	last = 0;
	for (i = 0 ; i < c->nrsupers ; i++) {
		current = &first;
		a = c->super[i];
		for (j = 0 ; j < a->nrparents ; j++) {
			b = a->parent[j];
			for (p = first ; p && (p != b) ; p = p->nextparent);
			if (p) {
				for (p = *current ; p && (p != b) ;
						p = p->nextparent);
					if (p == last) goto fail;
				if (!p) goto fail;
			} else {
				b->nextparent = *current;
				*current = b;
				n++;
			}
			current = &b->nextparent;
		}
		last = a;
	}
	c->nrparents = n;
	c->parent = NEW(class *,n);
	for (i = 0, p = first ; p ; p = p->nextparent)
		c->parent[i++] = p;
	return;
fail:
	report(c->id.p,306,c->id.nm);
}

/****************************************************************************
 * declaration
 */

class *class_new(pos p,name *nm, int nr, name **sup)
{
	structure *s = 0, *superstruct = 0;
	ident id;
	int i, j, n;
	class *c = 0, **super = NEW(class *, nr);

	if (!nm_new) {
		/* allocate names */
		nm_new = s2nm("new");
		nm_NewInit = s2nm("NewInit");
		nm_NewObject = s2nm("NewObject");
		nm_self = s2nm("self");
		nm_super = s2nm("super");
	}

	/* build list of super classes */
	for (i = n = 0 ; i < nr ; i++) {
		for (j = 0 ; j < i ; j++)
			if (sup[i] == sup[j]) break;
		if (i == j) {
			if ((super[n] = find_class(sup[i])) != 0) {
				if (super[n]->superstruct && (!superstruct))
					superstruct = super[n]->superstruct;
				n++;
			} else if ((s = find_struct(sup[i])) != 0) {
				if (!superstruct)
					superstruct = s;
			} 
		}
	}

	if ((c = find_class(nm)) != 0) {
		/* class alreadyd defined, check if it was the same */
		if (n != c->nrsupers) {
			report(p,309,nm);
			goto fail;
		}
		if (superstruct != c->superstruct) {
			report(p,309,nm);
			goto fail;
		}
		for (i = 0 ; i < n ; i++) {
			if (c->super[i] != super[i]) {
				report(p,309,nm);
				goto fail;
			}
		}
		DELETE(super);
		return c;
	}

	/* check if all supers are defind */
	/* check for multiple definde supers */
	for (superstruct = 0, i = n = 0 ; i < nr ; i++) {
		for (j = 0 ; j < i ; j++)
			if (sup[i] == sup[j]) break;
		if (i != j) 
			report(p,307,sup[i],nm);
		else if ((super[n] = find_class(sup[i])) != 0) {
			if (super[n]->superstruct) {
				if (superstruct)
					report(p,317,nm);
				else
					superstruct = super[n]->superstruct;
			}
			n++;
		} else if ((s = find_struct(sup[i])) != 0) {
			if (superstruct)
				report(p,317,nm);
			else
				superstruct = s;
		} else
			report(p,308,sup[i],nm);
	}

	/* allocate a new class */
	c = NEW(class, 1);
	c->ctx.mode = ctx_class;
	c->id.nm = nm;
	c->id.p = p;
	c->id.result = c->id.type = texpr_class(nm);
	c->nrsupers = n;
	c->super = super;
	c->next = ctx->classes;
	c->superstruct = superstruct;
	ctx->classes = c;
	add_nmhash(ctx->class_index,nm,c);
	shuffle(c);

	/* declare class type */
	id = c->id;
	define_tdef(id);

	/* declare class variable */
	id.type = texpr_ptr(texpr_class(nm));
	c->classvar = declare_id(store_global,id);

	/* declare self variable */
	push_context(&c->ctx);
	id.nm = nm_self;
	c->selfvar = define_id(store_class,id);

	/* declare super variable */
	id.nm = nm_super;
	c->supervar = define_id(store_class,id);

	if (c->superstruct) {
		for (i = 0 ; i < c->superstruct->nr ; i++)
			declare_id(store_class,c->superstruct->field[i]);
	}
	pop_context();
	return c;

fail:
	if (c)
		report(c->id.p,310,nm);
	DELETE(super);
	return c;
}

/****************************************************************************
 * cleanup
 */

void del_class(class *c)
{
	clean_context(&c->ctx);
	if (c->super) DELETE(c->super);
	if (c->parent) DELETE(c->parent);
	DELETE(c);
}

void destroy_classes(class *c)
{
	class *p;

	while ((p = c) != 0) {
		c = p->next;
		del_class(p);
	}
}

#ifdef DEBUG
/****************************************************************************
 * debugging
 */

void list_classes(FILE *fp, class *c)
{
	int n;

	for (; c ; c = c->next) {
		fprintf(fp,"extern class %s",c->id.nm);
		if (c->nrsupers)
			fprintf(fp," :");
		for (n = 0 ; n < c->nrsupers ; n++) {
			if (n) fprintf(fp,",");
			fprintf(fp," %s",c->super[n]->id.nm);
		}
		if (c->nrparents) {
			fprintf(fp," { /* ");
			for (n = c->nrparents-1 ; n >= 0 ; n--) {
				fprintf(fp,"%s",c->parent[n]->id.nm);
				if (n > 0) fprintf(fp,", ");
			}
			fprintf(fp," */\n");
		} else
			fprintf(fp," {};\n");
	}
}
#endif
