#include <util.h>
#include <texpr.h>
#include <struct.h>

/****************************************************************************
 * File:   type/texpr.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Basic type expressions (texpr).
 * Note that texprs are never deleted. New texprs can
 * be derived from the basics texprs using the routines below.
 * Since texprs are never deleted it is important that many
 * texprs are shared.
 *
 * NOTE:
 * Each type expression defines a type as defined in the program, this is
 * used for type checking. Each type expression also contains a 'real' field
 * this points to the real type expressed by the type expression. 
 * For example:
 *
 *	typedef float number;
 *	number a;
 *
 * The type of 'a' is 'number'. The real type of 'a' is 'float'. 
 *
 */

/****************************************************************************
 * Basic types
 */

texpr te_int		= {t_int,	&te_int,	0,		0};
texpr te_float		= {t_float,	&te_float,	0,		0};
texpr te_bool		= {t_bool,	&te_bool,	0,		0};
texpr te_name		= {t_name,	&te_name,	0,		0};
texpr te_void		= {t_void,	&te_void,	0,		0};
texpr te_any		= {t_any,	&te_any,	0,		0};
texpr te_null		= {t_null,	&te_null,	0,		0};
texpr te_string		= {t_string,	&te_string,	0,		0};
texpr te_char		= {t_int,	&te_char,	&te_string,	0};

/****************************************************************************
 * Pointer to texpr.
 *
 * Special cases:
 *	1) pointer to char --> string
 *	2) pointer to struct --> dictionary
 *
 * Error:
 *	1) pointer to void
 *	2) pointer to function
 *
 * Use the 'ptr' field to share an already existing texpr representing the
 * required type.
 */

texpr *texpr_ptr(texpr *t)
{
	texpr *p;

	if (t->real->flags & (t_void|t_func)) {
		report(HERE,234,texpr_str(t->real,0));
		return &te_any;
	}

	if (t->ptr)
		return t->ptr;

	switch (t->real->flags) {
	case t_struct:
		/* pointer to t_struct is t_dict */
		p = NEW(texpr,1);
		p->flags = t_dict;
		p->u_dict = t->real->u_struct;
		p->real = p;
		t->ptr = t->real->ptr = p;
		break;
	case t_class:
		/* pointer to t_class is t_inst */
		p = NEW(texpr,1);
		p->flags = t_inst;
		p->u_inst = t->real->u_class;
		p->real = p;
		t->ptr = t->real->ptr = p;
		break;
	default:
		/* pointer to other type */
		p = NEW(texpr,1);
		p->flags = t_ptr;
		p->u_ptr = t;

		if (t->real->ptr)
			p->real = t->real->ptr->real;
		else {
			p->real = NEW(texpr,1);
			p->real->real = p->real;

			switch (t->real->flags) {
			case t_struct:
				p->real->flags = t_dict;
				p->real->u_dict = t->real->u_struct;
				break;
			case t_class:
				p->real->flags = t_inst;
				p->real->u_inst = t->real->u_class;
				break;
			default:
				p->real->flags = t_ptr;
				p->real->u_ptr = t->real;
			}
			t->real->ptr = p->real;
		}
		t->ptr = p;
	}
	return p;
}

/****************************************************************************
 * Array of tepxr. Similar to pointer to texpr.
 * An array of struct is not allowed.
 */

texpr *texpr_array(texpr *t)
{
	if (t->real->flags & t_invalid) {
		report(HERE,235);
		return &te_any;
	}

	return texpr_ptr(t);
}

/****************************************************************************
 * struct texpr.
 * Look it up in structhash and share if it already exists.
 */

texpr *texpr_struct(name *nm)
{
	static nmhash	*structhash = 0;
	texpr *t;
	
	if ((t = (texpr *)find_nmhash(structhash,nm)) != 0)
		return t;
	t = NEW(texpr,1);
	t->flags = t_struct;
	t->real = t;
	t->u_struct = nm;
	add_nmhash(structhash,nm,t);
	return t;
}

/****************************************************************************
 * class texpr.
 * Look it up in classhash and share if it already exists.
 */

texpr *texpr_class(name *nm)
{
	static nmhash	*classhash = 0;
	texpr *t;
	
	if ((t = (texpr *)find_nmhash(classhash,nm)) != 0)
		return t;
	t = NEW(texpr,1);
	t->flags = t_class;
	t->real = t;
	t->u_class = nm;
	add_nmhash(classhash,nm,t);
	return t;
}

/****************************************************************************
 * typedef texpr.
 */

texpr *texpr_tdef(name *nm, texpr *td)
{
	texpr *t = NEW(texpr,1);

	t->flags = t_tdef;
	t->real = td->real;
	t->u_tdef = nm;

	return t;
}

/****************************************************************************
 * function texpr.
 * Lookup the function by looking at all function texprs with the same
 * result type.
 */

texpr *texpr_func(texpr *result, int argc, ident *argv)
{
	int i;
	texpr *t;

	result = result->real;

	for (t = result->func ; t ; t = t->ptr)
		if (t->u_func.argc == argc) {
			for (i = 0 ; i < argc ; i++)
				if (!identical_texpr(argv[i].type->real,
				     t->u_func.argv[i]))
					break;
			if (i >= argc)
				return t;
		}
	t = NEW(texpr,1);
	t->flags = t_func;
	t->real = t;
	t->u_func.result = result;
	t->u_func.argc = argc;
	t->u_func.argv = NEW(texpr *,argc);
	for (i = 0 ; i < argc ; i++)
		t->u_func.argv[i] = argv[i].type->real;
	t->ptr = result->func;
	result->func = t;
	return t;
}

/*******************************************************************************
 * Compute the size of a type (if it were stored on the stack)
 */

int texpr_sizeof(texpr *t)
{
	structure *s;

	if (!t)	return 0;
	switch (t->real->flags) {
	case t_void:
	case t_func: 
		return 0;
	case t_struct:
		if ((s = find_struct(t->real->u_struct)) != 0)
			return s->nr;
	case t_class:
		return -1;
	default:
		return 1;
	}
	
}

/*******************************************************************************
 * Make a string representing the type expression.
 * Used for debugging and in error messages.
 */

static void texpr_str0(texpr *t, name *nm, char *buf)
{
	int i, n;

	for (n = 0 ; t->flags == t_ptr ; n++, t = t->u_ptr);

	switch (t->flags) {
	case t_int:	strcat(buf,(t == &te_char) ? "char" : "int"); break;
	case t_float:	strcat(buf,"float"); break;
	case t_bool:	strcat(buf,"boolean"); break;
	case t_name:	strcat(buf,"name"); break;
	case t_string:	strcat(buf,"string"); break;
	case t_null:	strcat(buf,"null"); break;
	case t_any:	strcat(buf,"any"); break;
	case t_void:	strcat(buf,"void"); break;
	case t_tdef:	strcat(buf,t->u_tdef); break;
	case t_dict:	
		strcat(buf,"struct ");
		strcat(buf,t->u_struct); 
		n++;
		break;
	case t_struct:	
		strcat(buf,"struct ");
		strcat(buf,t->u_struct); 
		break;
	case t_class:
		strcat(buf,"class ");
		strcat(buf,t->u_class); 
		break;
	case t_inst:
		strcat(buf,"class ");
		strcat(buf,t->u_class); 
		n++;
		break;
	case t_func:
		strcat(buf,"(");
		texpr_str0(t->u_func.result,nm,buf);
		strcat(buf," (");
		for (i = 0 ; i < t->u_func.argc ; i++) {
			if (i) strcat(buf,",");
			texpr_str0(t->u_func.argv[i],0,buf);
		}
		strcat(buf,"))");
		break;
	default:
		strcat(buf,"<error>");
	}
	if (n || nm) strcat(buf," ");
	while (n--) strcat(buf,"*");
	if (nm) strcat(buf,nm);
}

char *texpr_str(texpr *t, name *nm)
{
	static char buf[128];

	buf[0] = '\0';
	if (!t)
		strcat(buf,"<NIL>");
	else
		texpr_str0(t,nm,buf);
	return buf;
}
