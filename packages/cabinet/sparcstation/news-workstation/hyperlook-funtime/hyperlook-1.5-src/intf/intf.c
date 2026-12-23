/****************************************************************************
file: 	intf.c		(c)1989 Turing Institute
author:	Arthur van Hoff

Description:
	Interface routines for HyperLook client programs.

	int hl_put(char *target, char *param, hl_any *value)
		set a parameter value of an object.

	hl_any *hl_get(char *target, char *param)
		get a parameter value of an object.

	int hl_exists(char *target)
		Returns 1 if the object exists, 0 otherwise.

	int hl_send(char *target, char *message, hl_any *args)
		Sends the message with args to the target.
		Returns 0 when the connection with HyperLook is lost,
		1 otherwise.

	int hl_send0(char *target, char *message, args.... ,0)
		Sends the message with args to the target (address string).
		The arguments are given as a null terminated list.
		Returns 0 when the connection with HyperLook is lost,
		1 otherwise.

	int hl_show(char *target)
		Show a stack or an object.  If the target is a stack, this
		client is automatically connected to it. Returns 0 when the
		connection with HyperLook is lost, 1 otherwise.

	int hl_hide(char *target)
		Hide a stack or an object.  Returns 0 when the connection
		with HyperLook is lost, 1 otherwise.

	int hl_connect(char *target)
		Connect the client to a stack. All event from the stack
		will then be send to this client.  Returns 0 when the 
		connection with HyperLook is lost, 1 otherwise.

	int hl_path(char *path)
		Adds the specified path to HyperLook's resource search list.
		If path is NULL, then adds the current directory. Returns
		0 when the connection to HyperLook is lost, 1 otherwise.

	int hl_ps(char *str)
		Send a postscript command to the HyperLook server.
		Use at your own risk.  Returns 0 when the connection with 
		HyperLook is lost, 1 otherwise.

*/

#include <stdio.h>
#include <varargs.h>
#include <sys/time.h>

#ifndef CONST
#define CONST
#endif

#include "hlps.h"
#include "token.h"
#include "hyperlook.h"

#define RESULTDELAY	5000

extern struct hl_ioq {
	hl_any *data;
	struct hl_ioq *next;
} *hl_ioq;

extern int		hl_base_token;
extern int		hl_base_tag;

int hl_put(target, param, value)
char *target;
char *param;
hl_any *value;
{
	hl_any *any, *object;

	if (!hl_ok()) 
		return(0);

	object = hl_new_address(target);
	if (!hl_valid_object(object)) {
		hl_free(object);
		hl_error("hl_put: invalid object");
		return(0);
	}

	hl_write(object);
	hlps_name(param);
	hl_write(value);
	hlps_put();
	hl_flush();
	hl_free(object);
	return(1);
}

hl_any *hl_get(target, param)
char *target, *param;
{
	hl_any *any, *object;
	struct hl_ioq **p, *q;

	if (!hl_ok()) 
		return(0);

	if ((object = hl_new_address(target)) == NULL) {
		hl_error("hl_get: invalid object");
		return(0);
	}

	hlps_name(param);
	hl_write(object);
	hlps_send();
	hlps_PrintClient();
	hl_flush();
	hl_free(object);

	while (1) {
		if (!wire_Notify(NULL) &&
		    wire_Errno != wire_EINTR)
			break;
		if (hl_ioq) {
			for (p = &hl_ioq; (*p)->next; p = &(*p)->next) {
				if ((*p)->data == hl_sync) {
					q = *p;
					any = q->next->data;
					*p = q->next->next;
					hl_destroy(q->next);
					hl_destroy(q);
					return (any);
				}
			}
		}
	}
}

int hl_exists(target)
char *target;
{
	hl_any *any, *object;
	struct hl_ioq **p, *q;

	if (!hl_ok()) 
		return(0);

	if ((object = hl_new_address(target)) == NULL) {
		hl_error("hl_exists: invalid object");
		return(0);
	}

	hl_write(object);
	hlps_checknull();
	hlps_PrintClient();
	hl_flush();
	hl_free(object);

	while (1) {
		if (!wire_Notify(NULL) &&
		    wire_Errno != wire_EINTR)
			break;
		if (hl_ioq) {
			for (p = &hl_ioq; (*p)->next; p = &(*p)->next) {
				if ((*p)->data == hl_sync) {
					q = *p;
					any = q->next->data;
					*p = q->next->next;
					hl_destroy(q->next);
					hl_destroy(q);
					return (any == hl_false);
				}
			}
		}
	}
}

int hl_send(target,message,args)
char *target;
char *message;
hl_any *args;
{
	hl_any *obj;

        if (!hl_ok())
                return(0);

	obj = hl_new_address(target);
        if (!hl_valid_object(obj)) {
		hl_free(obj);
                hl_error("hl_send: invalid target");
                return(0);
        }

        if (args) {
                if (args->type != hl_array_type) {
                        hlps_begin_array();
                        hl_write(args);
                        hlps_end_array();
                } else
                        hl_write(args);
        } else
                hl_write(hl_nullarray);
     
        hlps_name(message);
        hl_write(target);
        hlps_Send();
        hl_flush();
	hl_free(obj);
        return(1);
}    

int hl_send0(target, message, va_alist)
char *target;
char *message;
va_dcl
{
	register va_list alist;
	register hl_any *p, *obj;

	if (!hl_ok()) 
		return(0);

	obj = hl_new_address(target);

	if (!hl_valid_object(obj)) {
		hl_error("HL_send: invalid target");
		return(0);
	}

	hlps_begin_array();
	va_start(alist);
	while (p = va_arg(alist,hl_any *)) 
		hl_write(p);
	va_end(alist);
	hlps_end_array();

	hlps_name(message);
	hl_write(obj);
	hlps_Send();
	hl_flush();
	hl_free(obj);
	va_start(alist);
	while (p = va_arg(alist,hl_any *)) 
		hl_free(p);
	va_end(alist);
	return(1);
}

int hl_show(target)
char *target;
{
	hl_any *object;

	if (!hl_ok())
		return(0);

	object = hl_new_address(target);
	if (hl_valid_object(object)) {
		if (object->u.object.type == hl_Stack) {
			hl_write(object);
			hlps_ShowStack();
			hl_flush();
			hl_free(object);
			return(1);
		} else {
			hl_free(object);
			return(hl_send0(target,"Show",0));
		}
	} else {
		hl_free(object);
		return(0);
	}
}

int hl_hide(target)
char *target;
{
	hl_any *object;

	if (!hl_ok())
		return(0);

	object = hl_new_address(target);
	if (hl_valid_object(object)) {
		if (object->u.object.type == hl_Stack) {
			hl_write(object);
			hlps_HideStack();
			hl_flush();
			hl_free(object);
			return(1);
		} else {
			hl_free(object);
			return(hl_send0(target,"Hide",0));
		}
	} else {
		hl_free(object);
		return(0);
	}
}

int hl_connect(target)
char *target;
{
	return(hl_send0(target,"Connect",0));
}

int hl_path(path)
char *path;
{
	extern char *getwd();
	char pathname[256];

	if (hl_ok()) {
		hlps_path(path ? path : getwd(pathname));
		hl_flush();
		return(1);
	}
	return(0);
}

int hl_ps(postscript)
char *postscript;
{
	if (hl_ok()) {
		hlps_ps(postscript);
		return(1);
	} else
		return(0);
}
