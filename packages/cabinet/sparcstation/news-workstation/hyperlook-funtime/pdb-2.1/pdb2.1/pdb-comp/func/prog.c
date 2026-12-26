#include <util.h>
#include <func.h>
#include <context.h>
#include <ctype.h>
#include <ident.h>
#include <scanner.h>

/****************************************************************************
 * File:   func/prog.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Main program code generator.
 * Create entry/exit code if needed. Generation of cps code.
 */

int dbcode = 0;
int rmreturn = 1;
int optoffsets = 1;
int cpsmode = 0;

/****************************************************************************
 * cps extern sections are stored in this buffer.
 */

static int cpslen = 0, cpssiz = 0;
static char *cpsbuf = 0;

void cpschar(int c)
{
	if (!cpsmode) return;

	if (cpslen >= cpssiz) {
		char *buf;

		cpssiz = max(128,cpssiz<<1);
		buf = NEW(char,cpssiz);
		if (cpsbuf) {
			copybytes(buf,cpsbuf,cpslen);
			DELETE(cpsbuf);
		}
		cpsbuf = buf;
	}
	cpsbuf[cpslen++] = c;

	if (c == '\n')
		cpschar(')');
}

/****************************************************************************
 * extern <string> section
 */

void extern_section(name *nm)
{
	extern int cpsmode;

	if (!strcasecmp("PostScript",nm)) {
		switch (ctx->mode) {
		case ctx_local:
		case ctx_method:
			report(HERE,212,nm);
		default:
			scanpostscript();
		}
	} else if (cpsmode && (!strcasecmp("cps",nm))) {
		if (ctx->mode != ctx_global)
			report(HERE,212,nm);
		scancps();
	} else {
		report(HERE,203,nm);
		scanpostscript();
	}
}

/****************************************************************************
 * Output a single cdef
 */

static void make_cdef(identifier *id, int argc, ident *argv)
{
	int i;

	oprintf("\n)cdef %s(",id->id.nm);
	for (i = 0 ; i < argc ; i++) {
		if (i > 0) oprintf(",");
		switch (argv[i].type->real->flags) {
		case t_int:
			if ((argv[i].type->flags & t_tdef) &&
			    (argv[i].type->u_tdef == s2nm("fixed")))
				oprintf("fixed ");
			break;
		case t_bool:
			break;
		case t_float:
			oprintf("float ");
			break;
		case t_name:
			oprintf("string ");
			break;
		case t_string:
			if ((argv[i].type->flags & t_tdef) &&
			    (argv[i].type->u_tdef == s2nm("cstring")))
				oprintf("cstring ");
			else
				oprintf("string ");
			break;
		}
		if (argv[i].nm)
			oprintf("%s",argv[i].nm);
		else
			oprintf("a$%d",i);
	}
	oprintf(")\n");
	for (i = 0 ; i < argc ; i++) {
		if (argv[i].type->real->flags & 
			(t_int|t_bool|t_float|t_name|t_string)) {
			if (argv[i].nm)
				oprintf("%s ",argv[i].nm);
			else
				oprintf("a$%d ",i);
			switch (argv[i].type->real->flags) {
			case t_name:
				oprintf("cvn ");
				break;
			case t_bool:
				oprintf("0 ne ");
				break;
			}
		} else
			oprintf("null ");
	}
	oprintf("%X",id->id.nm);
	for (i = texpr_sizeof(id->id.result) ; i > 0 ; i--)
		oprintf(" pop");

}

/****************************************************************************
 * begin/end program
 */

void begin_program()
{
	push_context(new_context(ctx_global));
	if (cpsmode) begin_output();
}

void end_program()
{
	if (cpsmode) {
		identifier *id;
		char str[128], *p;
		int i;

		for (p = inputfile + strlen(inputfile) ; 
			(p > inputfile) && (*p != '/') ; p--);
		if (*p == '/') p++;

		for (i = 0 ; isalnum(p[i]) || (p[i] == '_') ; i++)
			str[i] = p[i];
		str[i] = '\0';

		begin_output();
		oprintf("\n)C: #define CPS_initialize_%s() ",str);
		oprintf("(ps_open_PostScript() && CPS_download_%s())\n",str);
		oprintf("\n)cdef CPS_download_%s()\n",str);

		end_output(1);
		end_output(0);
		if (cpslen) {
			/* output cps extern sections */
			oprintf("\n)%s\n",cpsbuf);
			cpslen = 0;
		}

		for (id = ctx->idents ; id ; id = id->next)
			if (id->defined && (id->id.type->real->flags & t_func))
				make_cdef(id,id->id.argc,id->id.argv);
	}
	delete_context(pop_context());
}
