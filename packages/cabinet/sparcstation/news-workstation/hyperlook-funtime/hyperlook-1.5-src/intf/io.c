/****************************************************************************
file: 	io.c		(c)1989 Turing Institute
author:	Arthur van Hoff

Description:
	Provide I/O utillities for HyperLook client programs.

	void hl_flush()
		Flush pending output to HyperLook.

	hl_any *hl_read0(int delay)
		Helper function for hl_read, that does the real work.
		Don't call this yourself. C is such a dirty language. 

	hl_any *hl_read(int delay)
		Read data from HyperLook, hl_ioerror is returned when
		the connection with HyperLook is lost. The delay (which
		is now obsolete and ignored) is given in micro seconds.
	
	int hl_write(hl_any *any)
		Write data to HyperLook. 0 is returned when the connection
		with HyperLook is lost, 1 otherwise.
*/

#include <stdio.h>
#include <sys/time.h>
#include <errno.h>
#include <sys/types.h>
#ifndef CONST
#define CONST
#endif
#include "hlps.h"
#include "token.h"
#include "hyperlook.h"

struct hl_ioq {
	hl_any *data;
	struct hl_ioq *next;
} *hl_ioq = NULL;

#define STRLEN	256

static char		strbuf[STRLEN];
static char		strbuf2[STRLEN];
static char		strbuf3[STRLEN];
extern int		hl_status;
extern int		hl_base_token;
extern int		hl_base_tag;

/****************************************************************************/

void hl_flush()
{
	ps_flush_PostScript();
}

/****************************************************************************/

hl_any *hl_read0(delay)
int delay;
{
	register int	n, i;
	register short	c;
	register char	*p, *name, *tname;
	register hl_any *any, *target, *args;
	register double d;

	if (!hl_ok())
		return(hl_ioerror);

	hl_flush();

	switch (n = wire_ReadInt()) {
	case 0:
		return(hl_null);
	case 1:
		return(hl_true);
	case 2:
		return(hl_false);
	case 3:
		wire_ReadString(strbuf);
		return(hl_new_name(strbuf));
	case 4:
		n = wire_ReadInt();
		any = hl_new_stringbody(n);
		wire_ReadString(any->u.string);
		return(any);
	case 5:
		n = wire_ReadInt();
		return(hl_new_number((double)n));
	case 6:
		d = wire_ReadFloat();
		return(hl_new_number(d));
	case 7:
		wire_ReadString(strbuf);
		return(hl_new_object(NULL,hl_Stack,strbuf));
	case 8:
		wire_ReadString(strbuf);
		n = wire_ReadInt();
		if (n == hl_Dynamic) {
			tname = strbuf2;
			wire_ReadString(tname);
		} else {
			tname = NULL;
		}
		wire_ReadString(strbuf3);
		return(hl_new_object(strbuf,n,strbuf3,tname));
	case 9:
		n = wire_ReadInt();
		any = hl_new_array_body(n);
		for (i = 0 ; i < n ; i++)
			any->u.array.argv[i] = hl_read0(delay);
		return(any);
	case 10:
		wire_ReadString(strbuf);
		name = str2name(strbuf);
		args = hl_read0(delay);
		target = hl_read0(delay);
		return(hl_new_message(target,name,args));
	case 11:
		hl_status = 0;
		return(hl_quit);
	case 12:
		return(hl_sync);
		break;
	default:
		fprintf(stderr, "hl_read0: HyperLook lost cookies: %d\n",n);
		hl_status = 0;
		return(hl_ioerror);
	}
}

hl_any *hl_read(delay)
int delay;
{
	int t;

	wire_ReadTag(t);

	if (t != hl_base_tag && 0) {
		fprintf(stderr, "hl_read: HyperLook lost cookies: %d\n",t);
		hl_status = 0;
		return(hl_ioerror);
	} else {
		return(hl_read0(delay));
	}
}

/****************************************************************************/

int hl_write(any)
hl_any *any;
{
	register int n;

	if (!hl_ok())
		return(0);

	if (!any) {
		hlps_null();
	} else {
		switch (any->type) {
		case hl_null_type:
			hlps_null();
			break;
		case hl_boolean_type:
			if (any->u.boolean)
				hlps_true();
			else
				hlps_false();
			break;
		case hl_number_type:
			n = (int)any->u.number;
			if (any->u.number == n)
				hlps_integer((int)any->u.number);
			else
				hlps_float(any->u.number);
			break;
		case hl_name_type:
			hlps_name(any->u.name);
			break;
		case hl_string_type:
			hlps_string(any->u.string, any->len);
			break;
		case hl_array_type:
			if (any->u.array.argc) {
				hlps_begin_array();
				for (n = 0 ; n < any->u.array.argc ; n++)
					hl_write(any->u.array.argv[n]);
				hlps_end_array();
			} else
				hlps_nullarray();
			break;
		case hl_message_type:
			hl_write(any->u.message.args);
			hlps_name(any->u.message.name);
			hl_write(any->u.message.target);
			hlps_Send();
			hl_flush();
			break;
		case hl_object_type:
			if (any->u.object.type == hl_Stack) {
				hlps_name(any->u.object.name);
				hlps_FindStack();
			} else {
				hlps_name(any->u.object.stack);
				hlps_name(any->u.object.name);
				hlps_FindObject();
			}
			break;
		default:
			hl_error("hl_write: object type error");
			return(0);
		}
	}
	hl_flush();
	return(1);
}
