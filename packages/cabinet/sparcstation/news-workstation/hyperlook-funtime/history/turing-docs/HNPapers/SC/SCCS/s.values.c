h25054
s 00000/00000/00107
d D 1.4 91/06/12 19:39:54 tim 4 3
c Graphical version w/ multiple sheets and vars
e
s 00000/00000/00107
d D 1.3 91/06/03 12:12:00 tim 3 2
c Graphical working version w/ references
e
s 00001/00001/00106
d D 1.2 91/05/14 23:30:13 tim 2 1
c First graphics version
e
s 00107/00000/00000
d D 1.1 91/05/12 12:12:54 tim 1 0
c date and time created 91/05/12 12:12:54 by tim
e
u
U
f e 0
t
T
I 1
/* %Z%%M% %I% %G% Tim NIblett */

#include <stdio.h>
#include "spread.h"

static char buf[1024];

char *string_value(Value v)
{
	switch (VTYPE(v)) {
D 2
		case V_NULL:	sprintf(buf, "%s", "<V_NULL>");
E 2
I 2
		case V_NULL:	buf[0] = '\0';
E 2
				break;
		case V_ERR:	sprintf(buf, "%s", "<V_ERR>");
				break;
		case V_BOOL:	if (v.v.b)
					sprintf(buf, "%s", "true");
				else
					sprintf(buf, "%s", "false");
				break;
		case V_NUM:	sprintf(buf, "%g", v.v.n);
				break;
		case V_STRING:	sprintf(buf, "\"%s\"", v.v.s);
				break;
	}
	return(buf);
}

char *unquoted_string_value(Value v)
{
	switch (VTYPE(v)) {
		case V_NULL:	sprintf(buf, "");
				break;
		case V_ERR:	sprintf(buf, "%s", "<V_ERR>");
				break;
		case V_BOOL:	if (v.v.b)
					sprintf(buf, "%s", "true");
				else
					sprintf(buf, "%s", "false");
				break;
		case V_NUM:	sprintf(buf, "%.2f", v.v.n);
				break;
		case V_STRING:	sprintf(buf, "%s", v.v.s);
				break;
	}
	return(buf);
}
Value new_bool_value(int b)
{
	Value v;

	VTYPE(v) = V_BOOL;
	VALUE(v).b = b;
	return(v);
}
Value new_num_value(FLOAT n)
{
	Value v;

	VTYPE(v) = V_NUM;
	VALUE(v).n = n;
	return(v);
}

Value new_string_value(char *s)
{
	Value v;

	VTYPE(v) = V_STRING;
	VALUE(v).s = s;
	return(v);
}

Value new_null_value(void)
{
	Value v;
	VTYPE(v) = V_NULL;
	VALUE(v).n = 0.0;
	return(v);
}

Value new_err_value(void)
{
	Value v;
	VTYPE(v) = V_ERR;
	VALUE(v).n = 0.0;
	return(v);
}

int values_differ(Value v1, Value v2)
{
	if (VTYPE(v1) != VTYPE(v2))
		return(1);
	switch (VTYPE(v1)) {
		case V_NULL:	return(0);
				break;
		case V_BOOL:	if (VALUE(v1).b == VALUE(v2).b) return(0);
				break;
		case V_NUM:	if (VALUE(v1).n == VALUE(v2).n) return(0);
				break;
		case V_STRING:	if (VALUE(v1).s == VALUE(v2).s) return(0);
				break;
		case V_ANY:	return(0);
				break;
	}
	return(1);
}

E 1
