#include <util.h>
#include <stdarg.h>

/****************************************************************************
 * File:   func/output.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Output PostScript data.
 * All output goes through 'oprintf' which outputs valid PostScript
 * tokens in a manner similar to 'printf'.
 * Output is buffered in nested buffers so that the order of the
 * output components may be changed as required. For example,
 * switch statements are output BEFORE the function definition.
 */

#ifdef gnu
extern char *vsprintf(char *, char *, va_list);
#endif

FILE *outfp = stdout;

/*********************************************************************
 * Output data.
 */

#define MAXOUT	32
#define OUTSIZE	1024

static int outstack[MAXOUT], *outsp = outstack;

static int outsize = 0;
static char *outbuffer = 0;
char *outbuf = 0;
char *outptr = 0;

static void grow_output(int len)
{
	char *buf;

	while (((outptr - outbuffer) + len) > outsize) {
		outsize = max((outsize<<1),OUTSIZE);
		buf = NEW(char,outsize);
		copybytes(buf,outbuffer,outptr - outbuffer);

		outptr = buf + (outptr - outbuffer);
		outbuf = buf + (outbuf - outbuffer);
		if (outbuffer) DELETE(outbuffer);
		outbuffer = buf;
	} 
}

void begin_output()
{
	if ((outsp - outstack) < MAXOUT) {
		*outsp++ = outptr - outbuf;
		outbuf = outptr;
	} else
		report(HERE,293);
}

void end_output(int prepend)
{
	if (outsp > outstack) {
		if (--outsp > outstack) {
			if (prepend) {
				/* put the current buffer BEFORE 
				   the previous buffer */
				grow_output(outptr-outbuf);
				copybytes(outptr - *outsp,
					  outbuf - *outsp,
					  (outptr - outbuf) + *outsp);
				copybytes(outbuf - *outsp,outptr,
					outptr - outbuf);
			} 
			outbuf -= *outsp;
		} else {
			fwrite(outbuf,outptr-outbuf,1,outfp);
			fflush(outfp);
			outbuf = outptr = outbuffer;
			outsp = outstack;
		}
	}
}

static void output_data(char *data, int len)
{
	if (outsp > outstack) {
		grow_output(len);
		copybytes(outptr,data,len);
		outptr += len;
	} else
		fwrite(data,len,1,outfp);
}

/*********************************************************************
 * Check if a name is a valid PostScript name
 */

static int valid_ps_name(char *str, int len)
{
	register int c;

	if (!len)
		return 0;

	while (len--)
		switch (c = *str++) {
		default:
			if ((c > ' ') && (c <= '~'))
				continue;
		case '(':
		case ')':
		case '<':
		case '>':
		case '[':
		case ']':
		case '{':
		case '}':
		case '/':
		case '%':
		case '\\':
			return 0;
		}
	return 1;
}

/*********************************************************************
 * Output a string (escape characters when needed).
 */

static void output_string(char *str, int len)
{
	char buf[16];
	register char *p;
	register int n, c;

	output_data("(",1);
	for (n = len, p = str ; n-- ; p++) {
		switch (c = *p) {
		case '\\':	output_data("\\\\",2); break;
		case '(':	output_data("\\(",2); break;
		case ')':	output_data("\\)",2); break;
		case '\n':	output_data("\\n",2); break;
		case '\r':	output_data("\\r",2); break;
		case '\t':	output_data("\\t",2); break;
		case '\b':	output_data("\\b",2); break;
		default:
			if ((c < ' ') || (c > '~')) {
				sprintf(buf,"\\%03o",c);
				output_data(buf,4);
			} else
				output_data(p,1);
		}
	}
	output_data(")",1);
}

/*********************************************************************
 * Output formatted data (like printf).
 * 	%s -- 	normal string
 * 	%d -- 	integer
 * 	%g -- 	double
 *	%S --	postscript string
 *	%X --	executable name
 *	%L --	literal name
 *	%M --	macro name
 *	%% -- 	comment
 */

void oprintf(char *fmt, ...)
{
	name *nm;
	char *p, buf[16];
	int n;
	double d;
	va_list args;

	va_start(args,fmt);
more:
	switch (*fmt) {
	case '%':
		switch (*++fmt) {
		case 's':
			if ((p = va_arg(args,char *)) != 0)
				output_data(p,strlen(p));
			break;
		case 'd':
			n = va_arg(args,int);
			sprintf(buf,"%d",n);
			output_data(buf,strlen(buf));
			break;
		case 'g':
			d = va_arg(args,double);
			sprintf(buf,"%g",d);
			output_data(buf,strlen(buf));
			break;
		case 'S':
			p = va_arg(args,char *);
			n = va_arg(args,int);
			if (p)
				output_string(p,n);
			break;
		case '%':
			output_data("%",1);
			break;
		case 'X':
			if ((nm = va_arg(args,name *)) != 0) {
				if (valid_ps_name(nm,namelen(nm)))
					output_data(nm,namelen(nm));
				else {
					output_string(nm,namelen(nm));
					output_data("load exec",9);
				}
			}
			break;
		case 'L':
			if ((nm = va_arg(args,name *)) != 0) {
				if (valid_ps_name(nm,namelen(nm))) {
					output_data("/",1);
					output_data(nm,namelen(nm));
				} else {
					output_string(nm,namelen(nm));
					output_data("cvn",3);
				}
			}
			break;
		case 'M':
			if ((nm = va_arg(args,name *)) != 0) {
				if (valid_ps_name(nm,namelen(nm))) {
					output_data("//",2);
					output_data(nm,namelen(nm));
				} else {
					output_string(nm,namelen(nm));
					output_data("load",4);
				}
			}
			break;
		default:
			report(HERE,294,*fmt);
		}
		fmt++; 
		goto more;
	case '\0':
		return;
	default:
		output_data(fmt++,1);
		goto more;
	}
}
