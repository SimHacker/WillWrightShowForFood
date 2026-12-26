#include <util.h>
#include <texpr.h>
#include <struct.h>
#include <context.h>

/****************************************************************************
 * File:   type/struct.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Structure can have two presentations in PostScript.
 *	1) as a dictionary. Every field is defined in the dictionary as 
 *	   a key/value pair.
 *	2) on the stack. Every value is stored on the stack in the
 *	   declared order. 
 *
 * Variation 1 is of type 'dict' (actually pointer to struct) while variation
 * 2 is of type struct. Value structs are generally used as a way to defined
 * multiple return values from functions.
 */

/****************************************************************************
 * Find a field of a structure
 */

ident *find_field(register structure *s, register name *nm)
{
	register int n;

	for (n = 0 ; n < s->nr ; n++)
		if (s->field[n].nm == nm)
			return &s->field[n];
	return 0;
}

int find_field_offset(register structure *s, register name *nm)
{
	register int n;

	for (n = 0 ; n < s->nr ; n++)
		if (s->field[n].nm == nm)
			return n;
	return -1;
}

/****************************************************************************
 * Find a structure
 */

structure *find_struct(name *nm)
{
	register structure *s;
	register context *p;

	for (p = ctx ; p ; p = p->next)
		if ((s = find_nmhash(p->struct_index,nm)) != 0)
			return s;
	return 0;
}

/****************************************************************************
 * Define a new structure in the current context
 * A structure contains an variable sized array of field identifiers.
 */

ident define_struct(ident id, int nr, ident *field)
{
	int n, m;
	structure *s;

	/* check the name */
	if (id.nm && (s = find_struct(id.nm))) {
		report(id.p,230,id.nm);
		id.nm = 0;
	}

	if (!id.nm) {
		static int struct_nr = 0;
		char buf[64];
		sprintf(buf,"$s%d",struct_nr++);
		id.nm = str2name(buf);
	}

	/* check the fields */
	for (n = 0 ; n < nr ; n++)
		if (field[n].type->real->flags & t_invalid) {
			report(field[n].p,231,field[n].nm,id.nm);
			field[n].nm = 0;
		} else {
			for (m = n+1 ; m < nr ; m++)
				if (field[n].nm == field[m].nm) {
					report(field[m].p,232,
						field[m].nm,id.nm);
					report(field[n].p,233,
						field[n].nm);
					field[m].nm = 0;
				}
		}


	s = NEW(structure,1);
	id.type = id.result = texpr_struct(id.nm);
	s->id = id;
	s->nr = nr;
	s->field = NEW(ident,nr);
	copybytes(s->field,field,sizeof(ident)*nr);
	s->next = ctx->structs;
	ctx->structs = s;
	add_nmhash(ctx->struct_index,id.nm,s);
	return id;
}

/****************************************************************************
 * Delete structures
 */

void destroy_structs(structure *p)
{
	structure *s;

	while ((s = p) != 0) {
		p = s->next;
		DELETE(s->field);
		DELETE(s);
	}
}

#ifdef DEBUG
/****************************************************************************
 * list structures
 */

void list_structs(FILE *fp, structure *s)
{
	int n;

	if (s) {
		list_structs(fp,s->next);

		fprintf(fp,"struct %s {\n",s->id.nm);
		for (n = 0 ; n < s->nr ; n++)
			fprintf(fp,"\t%s;\n",
				texpr_str(s->field[n].result,s->field[n].nm));
		fprintf(fp,"};\n");
	}
}
#endif
