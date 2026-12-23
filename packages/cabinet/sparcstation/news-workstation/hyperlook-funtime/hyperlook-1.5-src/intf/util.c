/****************************************************************************
file: 	util.c		(c)1989 Turing Institute
author:	Arthur van Hoff

Description:
	Utillity routines for HyperLook client programs.

	void *hl_alloc(int bytes);
	void hl_destroy(void *ptr);
		HyperLook memory management interface.

	char *str2name(char *str)
		Provide a hashed index for strings.

	hl_any *hl_new_float(double n)
	hl_any *hl_new_string(char *str)
	hl_any *hl_new_string_body(int len)
	hl_any *hl_new_name(char *str)
	hl_any *hl_new_address(char *addr)
	hl_any *hl_new_object(char *stack, int type, char *name [, char *tname])
	hl_any *hl_new_array_body(int len)
	hl_any *hl_new_array(hl_any *obj1, *obj2, *obj3, ....., NULL)
	hl_any *hl_new_message(hl_any *target, char *name, hl_any *args)
		Some routines to create new objects.

	int hl_match(hl_any *a, hl_any *b)
		Returns 1 if a and b match, 0 otherwise. Any NULL branch
		of the data structures matches anything.

	hl_any *hl_new_any();
		Alloc a new hl_any record (uninitialized).

	void hl_free(hl_any *p)
		Delete an entire data structure.

	void hl_print(FILE *fp, hl_any *p)
		Print a HyperLook data structure to a file.
*/

#include <stdio.h>
#include <varargs.h>

#ifndef CONST
#define CONST
#endif

#include "hlps.h"
#include "hyperlook.h"

#define HASHTABSIZ	513

extern void *malloc();
extern void free();
extern void bzero();
extern int strlen();
extern int strcmp();
extern void strcpy();

typedef struct name {
	struct name *next;
	char	data[2];
} name;

static name *hashtab[HASHTABSIZ];

/****************************************************************************/

void *hl_alloc(bytes)
int bytes;
{
	void *p;

	if (p = malloc(bytes)) {
		if (bytes) bzero(p,bytes);
		return p;
	} else {
		hl_error("hl_alloc: out of memory");
		return 0;
	}
}

void hl_destroy(ptr)
void *ptr;
{
	free(ptr);
}

/****************************************************************************/

char *str2name(str)
register char *str;
{
	register name *p;
	register int len = strlen(str);

	p = (name *)&hashtab[(str[0] + (str[len-1] * len)) % HASHTABSIZ];
	while (p->next) {
		p = p->next;
		if (!strcmp(p->data,str))
			return(p->data);
	}

	p->next = (name *)hl_alloc(sizeof(name *) + len + 1);
	p = p->next;
	p->next = NULL;
	strcpy(p->data,str);
	return(p->data);
}

/****************************************************************************/

hl_any *hl_new_float(value)
double value;
{
	register hl_any *any = hl_new_any();
	any->refcount = 0;
	any->type = hl_number_type;
	any->u.number = value;
	return(any);
}

hl_any *hl_new_string_body(len)
int len;
{
	register hl_any *any = hl_new_any();
	any->refcount = 0;
	any->len = len;
	any->type = hl_string_type;
	any->u.string = (char *)hl_alloc(len+1);
	any->u.string[0] = '\0';
	return(any);
}

hl_any *hl_new_string(value)
char *value;
{
	register hl_any *any = hl_new_string_body(strlen(value));
	strcpy(any->u.string,value);
	return(any);
}

hl_any *hl_new_name(value)
char *value;
{
	register hl_any *any = hl_new_any();
	any->len = strlen(value);
	any->refcount = 0;
	any->type = hl_name_type;
	any->u.name = str2name(value);
	return(any);
}

hl_any *hl_new_object(stack,type,name,tname)
char *stack;
hl_type type;
char *name;
char *tname;
{
	int i;
	register hl_any *any = hl_new_any();
	any->refcount = 0;
	any->type = hl_object_type;
	any->u.object.stack = (stack ? str2name(stack) : NULL);

	if ((any->u.object.type = type) == hl_Dynamic) {
		if (tname) {
			any->u.object.tname = tname = str2name(tname);
			for (i = 0 ; i < hl_nr_object_types-1 ; i++)
				if (tname == hl_object_type_names[i]) {
					any->u.object.type = i;
					break;
				}
		} else
			any->u.object.tname = 0;
	} else
		any->u.object.tname = hl_object_type_names[type];

	any->u.object.name = (name ? str2name(name) : NULL);
	return(any);
}

hl_any *hl_new_address(addr)
char *addr;
{
	char st[64], tp[64], obj[64];
	char *p, *q;

	if (addr == 0) return 0;

	for (p = addr, q = st ; *p && (*p != ':') && (*p != '(') ; *q++ = *p++);
	*q = '\0';
	if ((st[0] == '*') && (st[1] == '\0')) st[0] = '\0';

	if (*p == '\0')
		return hl_new_object(ANY, hl_Stack, st[0] ? st : ANY);

	if (*p == ':') {
		for (p++, q = tp ; *p && (*p != '(') ; *q++ = *p++);
		*q = '\0';
		if ((tp[0] == '*') && (tp[1] == '\0')) tp[0] = '\0';

		if (*p == '\0')
			return hl_new_object(st[0] ? st : ANY, ANY,
				tp[0] ? tp : ANY);
	} else {
		strcpy(tp,st);
		st[0] = '\0';
	}

	for (p++, q = obj ; *p && (*p != ')') ; *q++ = *p++);
	*q = '\0';
	if ((obj[0] == '*') && (obj[1] == '\0')) obj[0] = '\0';

	return hl_new_object(st[0] ? st : ANY, tp[0] ? hl_Dynamic : ANY,
			obj[0] ? obj : ANY, tp[0] ? tp : ANY);
}

hl_any *hl_new_array_body(argc)
int argc;
{
	register hl_any *any;

	if (!argc)
		return(hl_nullarray);
	any = hl_new_any();
	any->refcount = 0;
	any->type = hl_array_type;
	any->u.array.argc = argc;
	any->u.array.argv = (hl_any **)hl_alloc(sizeof(hl_any *) * argc);
	return(any);
}

hl_any *hl_new_array(va_alist)
va_dcl
{
	register hl_any *any;
	register int argc = 0;
	register va_list alist;
	register hl_any *p;

	va_start(alist);
	while (va_arg(alist,hl_any *))
		argc++;
	va_end(alist);

	if (!argc)
		return(hl_nullarray);

	any = hl_new_array_body(argc);

	va_start(alist);
	argc = 0;
	while (p = va_arg(alist,hl_any *))
		any->u.array.argv[argc++] = p;
	va_end(alist);

	return(any);
}

hl_any *hl_new_message(target,name,args)
hl_any *target;
char *name;
hl_any *args;
{
	register hl_any *any = hl_new_any();

	any->refcount = 0;
	any->type = hl_message_type;
	any->u.message.target = target;
	any->u.message.name = (name ? str2name(name) : NULL);
	any->u.message.args = args;
	return(any);
}

/****************************************************************************/

int hl_match(any1,any2)
register hl_any *any1, *any2;
{
	register int n;

	if (any1 == any2)
		return(1);
	if ((!any1) || (!any2))
		return(1);
	if (any1->type != any2->type)
		return(0);
	switch (any1->type) {
	case hl_boolean_type:
		return(any1->u.boolean == any2->u.boolean);
	case hl_null_type:
		return(1);
	case hl_number_type:
		return(any1->u.number == any2->u.number);
	case hl_string_type:
		if (any1->len != any2->len) return 0;
		return(!strcmp(any1->u.string,any2->u.string));
	case hl_name_type:
		return(any1->u.name == any2->u.name);
	case hl_object_type:
		if (any1->u.object.type != any2->u.object.type) {
			if (any1->u.object.type && any2->u.object.type)
				return(0);
		} else if (any1->u.object.tname != any2->u.object.tname) {
			if (any1->u.object.tname && any2->u.object.tname)
				return(0);
		}
		if (any1->u.object.stack != any2->u.object.stack) {
			if (any1->u.object.stack && any2->u.object.stack)
				return(0);
		}
		if (any1->u.object.name != any2->u.object.name) {
			if (any1->u.object.name && any2->u.object.name)
				return(0);
		}
		return(1);
	case hl_array_type:
		if (any1->u.array.argc != any2->u.array.argc)
			return(0);
		for (n = 0 ; n < any1->u.array.argc ; n++)
			if (!hl_match(any1->u.array.argv[n],any2->u.array.argv[n]))
				return(0);
		return(1);
	case hl_message_type:
		if (!hl_match(any1->u.message.target,any2->u.message.target))
			return(0);
		if (!hl_match(any1->u.message.args,any2->u.message.args))
			return(0);
		if (any1->u.message.name != any2->u.message.name) {
			if (any1->u.message.name && any2->u.message.name)
				return(0);
		}
		return(1);
	default:
		hl_error("hl_match: object type error");
		return(0);
	}
}

/****************************************************************************/

static hl_any *hl_any_freelist = 0;

hl_any *hl_new_any()
{
	hl_any *p;

	if (p = hl_any_freelist) {
		hl_any_freelist = p->u.message.target;
		bzero(p,sizeof(hl_any));
	} else
		p = hl_alloc(sizeof(hl_any));
	return p;
}

void hl_free(any)
register hl_any *any;
{
	register int n;

	if (!any)
		return;
	if (any->refcount >= 128)
		return;
	if (any->refcount-- > 0)
		return;

	switch (any->type) {
	case hl_boolean_type:
	case hl_null_type:
		/* should never happen */
	case hl_number_type:
	case hl_name_type:
	case hl_object_type:
		break;
	case hl_array_type:
		for (n = 0 ; n < any->u.array.argc ; n++)
			hl_free(any->u.array.argv[n]);
		hl_destroy(any->u.array.argv);
		break;
	case hl_message_type:
		hl_free(any->u.message.target);
		hl_free(any->u.message.args);
		break;
	case hl_string_type:
		hl_destroy(any->u.string);
		break;
	default:
		printf("type %d\n",any->type);
		hl_error("hl_free: object type error");
		return;
	}

	any->u.message.target = hl_any_freelist;
	hl_any_freelist = any;
}

/****************************************************************************/

void hl_print(fp,any)
register FILE *fp;
register hl_any *any;
{
	register int n;
	register char *p;

	if (!any) {
		fprintf(fp,"NIL");
		return;
	}
	switch (any->type) {
	case hl_number_type:
		fprintf(fp,"%g",any->u.number);
		break;
	case hl_boolean_type:
		fprintf(fp,(any->u.boolean ? "true" : "false"));
		break;
	case hl_string_type:
		fprintf(fp,"(");
		for (n = any->len, p = any->u.string ; n-- ; p++) {
			switch (*p) {
			case '\0': fprintf(fp,"\\0"); break;
			case '\n': fprintf(fp,"\\n"); break;
			case '\t': fprintf(fp,"\\t"); break;
			case '\f': fprintf(fp,"\\f"); break;
			case '\r': fprintf(fp,"\\r"); break;
			case '\b': fprintf(fp,"\\b"); break;
			case '(': fprintf(fp,"\\("); break;
			case ')': fprintf(fp,"\\)"); break;
			default:
				if (*p < ' ')
					fprintf(fp,"\\%03o",*p);
				else
					fprintf(fp,"%c",*p);
			}
		}
		fprintf(fp,")");
		break;
	case hl_name_type:
		fprintf(fp,"/%s",any->u.name);
		break;
	case hl_null_type:
		fprintf(fp,"null");
		break;
	case hl_object_type:
		if (any->u.object.stack)
			fprintf(fp,"%s:",any->u.object.stack);
		fprintf(fp,"%s(%s)",
			any->u.object.type ? any->u.object.tname : "*",
			any->u.object.name ? any->u.object.name : "*");
		break;
	case hl_array_type:
		fprintf(fp,"[");
		for (n = 0 ; n < any->u.array.argc ; n++) {
			hl_print(fp,any->u.array.argv[n]);
			if ((n+1) < any->u.array.argc)
				fprintf(fp," ");
		}
		fprintf(fp,"]");
		break;
	case hl_message_type:
		fprintf(fp,"message(");
		hl_print(fp,any->u.message.target);
		if (any->u.message.name)
			fprintf(fp,",%s,",any->u.message.name);
		else
			fprintf(fp,",NIL,");
		hl_print(fp,any->u.message.args);
		fprintf(fp,")");
		break;
	default:
		hl_error("hl_print: object type error");
		return;
	}
}
