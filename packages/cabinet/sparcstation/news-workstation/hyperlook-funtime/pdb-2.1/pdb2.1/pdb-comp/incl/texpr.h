#ifndef _texpr_
#define _texpr_

/****************************************************************************
 * File:   texpr.h
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Type expression data structure.
 */

#define MAXARGC		31

#define u_ptr		u.uptr
#define u_tdef		u.utdef
#define u_struct	u.ustruct
#define u_dict		u.udict
#define u_class		u.uclass
#define u_inst		u.uinst
#define u_func		u.ufunc

struct ident;
typedef struct texpr texpr;

enum {
	t_int		= 0000001,		/* integer */
	t_float		= 0000002,		/* real */
	t_bool		= 0000004,		/* boolean */
	t_name		= 0000010,		/* name */
	t_string	= 0000020,		/* string */
	t_null		= 0000040,		/* null */
	t_ptr		= 0000100,		/* array */
	t_struct	= 0000200,		/* value structure */
	t_dict		= 0000400,		/* structure */
	t_class		= 0001000,		/* class */
	t_inst		= 0002000,		/* instance (ptr to class) */
	t_any		= 0004000,		/* any */

	t_void		= 0010000,		/* void */
	t_tdef		= 0020000,		/* typedef */
	t_func		= 0040000,		/* function */

	t_array		= t_ptr,		/* same as pointer */
	t_number	= t_int|t_float,	/* a number */

	t_invalid	= t_void|t_func|t_class|t_struct
};

struct texpr {
	int		flags;			/* type of type */
	texpr		*real;			/* resolved type expression */
	texpr		*ptr;			/* reference to ptr to type */
	texpr		*func;			/* reference to func of type */
	union {
		name		*ustruct;	/* structure name */
		name		*udict;		/* dictionary name */
		name		*uclass;	/* class name */
		name		*uinst;		/* class name */
		name		*utdef;		/* type name */
		texpr		*uptr;		/* pointer to type */
		struct {
			texpr	*result;	/* function result */
			int	argc;		/* number of function args */
			texpr	**argv;		/* function args */
		} ufunc;
	} u;
};

/* result of cmp_texpr */
typedef enum {
	t_same, 
	t_similar, 
	t_different
} cmp_texpr_result;

#define identical_texpr(t1,t2)	(cmp_texpr(t1,t2) == t_same)

/* simple types */
extern texpr te_int;
extern texpr te_float;
extern texpr te_bool;
extern texpr te_name;
extern texpr te_string;
extern texpr te_void;
extern texpr te_any;
extern texpr te_null;
extern texpr te_char;

/* creating new type expressions */
#define texpr_enum(nm)		(&te_int)
extern texpr *texpr_ptr(texpr *t);
extern texpr *texpr_array(texpr *t);
extern texpr *texpr_struct(name *nm);
extern texpr *texpr_class(name *nm);
extern texpr *texpr_tdef(name *nm, texpr *td);
extern texpr *texpr_func(texpr *result, int argc, struct ident *argv);

extern cmp_texpr_result match_texpr(texpr *to, texpr *from);
extern cmp_texpr_result cmp_texpr(texpr *t1, texpr *t2);
extern char *texpr_str(texpr *t, name *nm);

extern int texpr_sizeof(texpr *t);

/* _texpr_ */
#endif
