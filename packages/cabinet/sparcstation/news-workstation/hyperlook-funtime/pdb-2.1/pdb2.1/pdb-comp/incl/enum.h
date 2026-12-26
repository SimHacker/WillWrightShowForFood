#ifndef _enum_
#define _enum_

/****************************************************************************
 * File:   incl/enum.h
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Enumerated values.
 */

struct expr;
typedef struct enum_value enum_value;

struct enum_value {
	name		*nm;
	int		value;
	enum_value	*next;
};

extern int define_enum(name *nm);
extern void add_enum_value(name *nm, struct expr *e);
extern enum_value *find_enum_value(name *nm);
extern int is_enum_name(name *nm);
extern void destroy_enums(enum_value *v);

#ifdef DEBUG
extern void list_enum_values(FILE *, enum_value *);
#endif

/* _enum_ */
#endif
