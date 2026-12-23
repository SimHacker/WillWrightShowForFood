/*****************************************************************
file: main.c		(c)1989 Turing Institute
author: Arthur van Hoff

Description:
	Main interface routines for HyperLook clients.

	void hl_error(char *str)
		Print an error on stderr.

	void hl_register(int (*)() handler, char *obj, char *message)
		Register a procedure, as with HN_register, but with the
		message target object and name as specified as strings
		instead of hl_any objects. The obj string may be in the
		form of "Stack:Object" to match messages to a
		particular object on a particular stack, or "Stack" to
		match messages to a particular stack. The message
		string is simply the name of the message (without a
		leading slash). Either obj or message may be specified
		as ANY, which will match anything, as with
		hl_register_any.

	void hl_register_any(int (*)() handler, hl_any *match)
		Register a procedure. The procedure will be called by
		hl_listen (see below) when the input from HyperLook
		matches the 'match' argument. Any part of the 'match'
		data structure can be set to ANY which will match with
		anything.  If the handler returns 0 other handlers will
		be considered.  If it returns 1 NO other handlers will
		be considered for the input.

	void hl_enqueue(hl_any *any)
		Append an object to the end of the HyperLook incoming
		message queue. It will be dispatched as if it were
		received over the wire.

	void hl_flush_input()
		Throws away everything on the HyperLook incoming
		message queue. 

	int hl_listen(int delay)
		Listen for input. When input is received a list of
		registered handlers is checked and the appropriate
		handler is called. The input is passed as the first
		argument to the handler. When the input is of the
		hl_message_type type, a second argument (the argument
		count) and a third argument (the argument vector) are
		passed on as well.

	int hl_start(char *programname)
		Connect the client to HyperLook using its processid and
		the programname. This routine should be called before
		you can communicate to HyperLook or use any of the
		data-structures.  Returns 1 if the connection was
		established, 0 otherwise.

	int hl_stop()
		Disconnect the client from HyperLook. Always returns 1.

*/

#include <stdio.h>
#include <sys/time.h>
#ifndef CONST
#define CONST
#endif
#include "hlps.h"
#include "token.h"
#include "hyperlook.h"

extern int getpid();

extern struct hl_ioq {
	hl_any *data;
	struct hl_ioq *next;
} *hl_ioq;

typedef struct hl_listen_entry {
        struct hl_listen_entry  *next;
        hl_any                  *match;
        int                     (*handler)();
} hl_listen_entry;

static hl_listen_entry *hl_listen_q = NULL;

int 		hl_running = 0;
int		hl_verbose = 0;
int		hl_intro = 0;
static int 	hl_initialized = 0;
int		hl_status = 1;
int		hl_listen_exit_status = 0;
int		hl_base_token;
int		hl_base_tag;
wire_Wire	hl_wire;

char 		*hl_object_type_names[hl_nr_object_types+1];

hl_any  *hl_true = NULL,
        *hl_false = NULL,
        *hl_null = NULL,
        *hl_nullarray = NULL,
        *hl_ioerror = NULL,
        *hl_timeout = NULL,
        *hl_quit = NULL,
	*hl_sync = NULL;


void
hl_error(str)
char *str;
{
	fprintf(stderr,"hl_error: %s\n",str);
}

void hl_register(handler,obj,message)
int (*handler)();
char *obj;
char *message;
{
	hl_register_any(handler,hl_new_message(hl_new_address(obj),message,ANY));
}

void hl_register_any(handler,match)
int (*handler)();
hl_any *match;
{
        register hl_listen_entry **p = &hl_listen_q;

        while (*p)
                p = &(*p)->next;
        
        *p = (hl_listen_entry *)hl_alloc(sizeof(hl_listen_entry));
        (*p)->next = NULL;
        (*p)->match = match;
        (*p)->handler = handler;
}

static hl_any *hl_dequeue()
{
	hl_any *any;
	struct hl_ioq *p;

	if (hl_ioq) {
		any = hl_ioq->data;
		p = hl_ioq;
		hl_ioq = hl_ioq->next;
		hl_destroy(p);
		return (any);
	} else
		return ((hl_any *)0);
}

void hl_enqueue(any)
hl_any *any;
{
	struct hl_ioq **p = &hl_ioq;

	while (*p)
		p = &(*p)->next;

	*p = (struct hl_ioq *)hl_alloc(sizeof(struct hl_ioq));
	(*p)->data = any;
	(*p)->next = NULL;
}

void hl_flush_input()
{
	hl_any *any;

	while (any = hl_dequeue())
		hl_free(any);
}

int hl_listen(delay)
int delay;
{
	struct timeval tm;
	int exit_status;
	hl_any *any;

	if (delay != hl_forever) {
		tm.tv_sec = delay / 1000;
		tm.tv_usec = delay % 1000 * 1000;
	}

 	hl_listen_exit_status = 0;
	while (hl_listen_exit_status == 0) {
		if (any = hl_dequeue()) {
			if (any == hl_ioerror) {
				hl_status = 0;
				hl_listen_exit_status = EOF;
			}
			hl_dispatch(any);
		} else if (!wire_Notify(delay == hl_forever ? NULL : &tm)) {
			if (wire_Errno == wire_EINTR)
				continue;
			if (wire_Errno == wire_ETIMEOUT || wire_Errno == 0)
				hl_enqueue(hl_timeout);
			else {
				hl_enqueue(hl_ioerror);
			}
		}
	}

	exit_status = hl_listen_exit_status;
	hl_listen_exit_status = 0;
	return (exit_status);
}

static void
hl_handle_message(tag, data)
int tag;
char *data;
{
	hl_enqueue(hl_read0(0));
}

static int
hl_dispatch(any)
hl_any *any;
{
        register hl_listen_entry *p;
	register int status, n;

	if (hl_verbose) {
		fprintf(stderr,"hl_dispatch: ");
		hl_print(stderr,any);
		fprintf(stderr,"\n");
	}
	status = 0;
	n = 0;
	p = hl_listen_q;
	while (p && (status == 0)) {
		if (hl_match(p->match,any)) {
			n++;
			if (any->type == hl_message_type) {
				status = (*p->handler)(any,
				any->u.message.args->u.array.argc,
				any->u.message.args->u.array.argv);
			} else 
				status = (*p->handler)(any);
		}
		p = p->next;
	}

	if (status < 0)
		hl_listen_exit_status = 1;

	if (any == hl_ioerror)
		hl_listen_exit_status = EOF;

	if (any == hl_quit)
		hl_listen_exit_status = 1;

	hl_free(any);
	return(status);
}

int hl_start(progname)
char *progname;
{
	if (!hl_initialized) {
		/* setup some constants */
		hl_constant(hl_null = hl_new_any());
		hl_null->type = hl_null_type;

		hl_constant(hl_true = hl_new_any());
		hl_true->type = hl_boolean_type;
		hl_true->u.boolean = 1;

		hl_constant(hl_false = hl_new_any());
		hl_false->type = hl_boolean_type;
		hl_false->u.boolean = 0;

		hl_constant(hl_nullarray = hl_new_any());
		hl_nullarray->type = hl_array_type;
		hl_nullarray->u.array.argc = 0;
		hl_nullarray->u.array.argv = (hl_any **)hl_alloc(0);

		hl_constant(hl_quit = hl_new_name("quit"));
		hl_constant(hl_timeout = hl_new_name("timeout"));
		hl_constant(hl_ioerror = hl_new_name("ioerror"));
		hl_constant(hl_sync = hl_new_name("sync"));

		hl_object_type_names[0] =
			str2name("*");
		hl_object_type_names[(int)hl_Stack] =
			str2name("Stack");
		hl_object_type_names[(int)hl_BackGround] =
			str2name("BackGround");
		hl_object_type_names[(int)hl_Card] =
			str2name("Card");
		hl_object_type_names[(int)hl_Button] =
			str2name("Button");
		hl_object_type_names[(int)hl_EditText] =
			str2name("EditText");
		hl_object_type_names[(int)hl_Slider] =
			str2name("Slider");
		hl_object_type_names[(int)hl_PullDown] =
			str2name("PullDown");
		hl_object_type_names[(int)hl_ColorSelect] =
			str2name("ColorSelect");
		hl_object_type_names[(int)hl_Canvas] =
			str2name("Canvas");
		hl_object_type_names[(int)hl_Dynamic] =
			str2name("Dynamic");

		hl_initialized = 1;
	}
	if (!hl_running) {
		char *hlhome, *getenv();
		if ((hlhome = getenv("HLHOME")) == NULL) {
			hl_error("hl_start: please set $HLHOME");
			return(0);
		}
		if (hl_verbose)
			fprintf(stderr,"hl_start: starting\n");

		if ((hl_wire = wire_Open(NULL)) == NULL) {
			hl_error("hl_start: cannot connect to OpenWindows server");
			return(0);
		}
		hl_running = 1;

		hl_base_token = wire_AllocateTokens(hl_wire, 7);
		hl_base_tag = wire_AllocateTags(1);
		wire_RegisterTag(hl_base_tag, hl_handle_message, NULL);

		hl_listen_exit_status = 0;

		hlps_start(hlhome,(progname ? progname : "unknown"),
			   getpid(),hl_intro,hl_base_token,hl_base_tag);

		hl_flush();
		if (hl_verbose)
			fprintf(stderr,"hl_start\n");
	}
	return(1);
}

int hl_stop()
{
	if (hl_running) {
		hlps_stop();
		hl_flush();
		wire_Close(hl_wire);
		hl_running = 0;
		if (hl_verbose)
			fprintf(stderr,"hl_stop\n");
	}
	hl_listen_q = 0;
	return(1);
}
