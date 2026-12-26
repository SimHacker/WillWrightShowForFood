#include <util.h>
#include <op.h>
#include <ps.h>
#include <ctype.h>

/****************************************************************************
 * File:   out.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Output formatted or raw PostScript tokens from the 'ps' list.
 */

#define OUT(c)		fputc(c,stdout)
#define OUTPUT(s,n)	fwrite(s,n,1,stdout)
#define ps_out(s)	ps_out0(s,strlen(s))
#define ps_outs(s)	ps_out0(s,sizeof(s)-1)

extern int format;
extern int maxcol;
extern int hexstr;
extern int share;
extern int indentw;

static int col = 0;
static int indent = 0;
static int space = 0, newline = 0;

nmhash *nlnames;

/*************************************************************************
 * Check if a name is a valid PostScript name.
 */

int valid_ps_name(char *str, int len)
{
	register int c;

	if (len <= 0) return 0;

	while (len--)
		switch (c = *str++) {
		default:
			if ((c > ' ') && (c <= '~'))
				continue;
			else
				return 0;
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

/*************************************************************************
 * Output indentation if needed
 */

void ps_indent()
{
	if (format) {
		for (; (col+8) <= (indent * indentw) && (col < maxcol-20) ; col += 8)
			OUT('\t');
		for (; col < (indent * indentw) && (col < maxcol-20) ; col++)
			OUT(' ');
	}
}

/*************************************************************************
 * Output a newline (if needed).
 */

void ps_nl()
{
	OUT('\n');
	space = 0;
	newline = 0;
	col = 0;
}

/*************************************************************************
 * Output a token, insert a space before it if needed.
 */

static void ps_out0(char *str, int len)
{
	if (newline || (format && ((col + len) >= maxcol)))
		ps_nl();

	ps_indent();

	if (space) {
		switch (*str) {
		case ']':
		case '}':
			break;
		case '[':
		case '{':
		case '(':
		case '<':
		case '/':
			if (!format) break;
		default:
			OUT(' ');
		}
	}
	OUTPUT(str,len);
	switch (str[len-1]) {
	case '[':
	case '{':
		space = 0; break;
	case ']':
	case '}':
	case ')':
	case '>':
		space = 0;
		if (!format) break;
	default:
		space = 1; break;
	}
	col += len;
}

/*************************************************************************
 * Output a PostScript string. Make sure that special characters in the
 * string are escaped.
 */

void output_str(unsigned char *s, int len)
{
	int c;

	if (newline || (format && ((col + len) >= maxcol)))
		ps_nl();
	ps_indent();

	if ((len == 0) && share) {
		ps_outs("//nullstring");
		return;
	}

	if (hexstr) {
		ps_outs("<");
		while (len--) {
			if ((c = ((int)(*s & 0xF0)>>4)) < 10)
				c += '0';
			else
				c += 'A' - 10;
			OUT(c);
			if ((c = (*s++ & 0x0F)) < 10)
				c += '0';
			else
				c += 'A' - 10;
			OUT(c);
			col += 2;
			if (format && len && (col > maxcol)) {
				col = 0;
				OUT('\n');
			}
		}
		OUT('>');
	} else {
		ps_outs("(");
		while (len--) {
			switch (c = *s++) {
			case '(':	 OUTPUT("\\(",2); col += 2; break;
			case ')':	 OUTPUT("\\)",2); col += 2; break;
			case '\n':	 OUTPUT("\\n",2); col += 2; break;
			case '\f':	 OUTPUT("\\f",2); col += 2; break;
			case '\b':	 OUTPUT("\\b",2); col += 2; break;
			case '\r':	 OUTPUT("\\r",2); col += 2; break;
			case '\t':	 OUTPUT("\\t",2); col += 2; break;
			case '\\':	 OUTPUT("\\\\",2); col += 2; break;
			default:
				if (isprint(c)) {
					OUTPUT((char *)s-1,1);
					col++;
				} else {
					char buf[6];
					sprintf(buf,"\\%03o",c);
					OUTPUT(buf,4);
					col += 4;
				}
			}
			if (format && len && (col > maxcol)) {
				col = 0;
				OUTPUT("\\\n",2);
			}
		}
		OUT(')');
	}
	col++;
	newline = 0;
	space = format;
}

/*************************************************************************
 * Output a postscript token.
 */

void ps_output0(postscript *p)
{
	static char buf[512];

	if (!p)
		return;

	ps_output0(p->next);

	switch (p->flags) {
	case p_comment:
		if (format) {
			if (col)
				ps_nl();
			ps_indent();
			OUT('%');
			OUTPUT(p->u.str.data,p->u.str.len);
			ps_nl();
		}
		break;
	case p_bypass:
		if (col) ps_nl();
		OUTPUT(p->u.str.data,p->u.str.len);
		ps_nl();
		break;
	case p_str:
		output_str((unsigned char *)p->u.str.data,p->u.str.len);
		break;
	case p_num:
		sprintf(buf,"%g",p->u.num);
		ps_out(buf);
		break;
	case p_name:
		if (valid_ps_name(p->u.nm,namelen(p->u.nm))) {
			sprintf(buf,"/%s",p->u.nm);
			ps_out(buf);
		} else {
			output_str((unsigned char *)p->u.nm,namelen(p->u.nm));
			ps_outs("cvn");
		}
		break;
	case p_xname:
		if (is_macro_name(p->u.nm)) {
			if (valid_ps_name(p->u.nm+2,namelen(p->u.nm)-2))
				ps_out0(p->u.nm,namelen(p->u.nm));
			else {
				output_str((unsigned char*)p->u.nm+1,
					namelen(p->u.nm)-1);
				ps_outs("cvn load");
			}
		} else if (valid_ps_name(p->u.nm,namelen(p->u.nm)))
			ps_out0(p->u.nm,namelen(p->u.nm));
		else {
			output_str((unsigned char *)p->u.nm,namelen(p->u.nm));
			ps_outs("load exec");
		}
		if (format && find_nmhash(nlnames,p->u.nm))
			newline = 1;
		break;
	case p_op:
		switch (p->u.op.nr) {
		case p_copy:
			if (op0(p) == 1)
				ps_outs("dup");
			else {
				sprintf(buf,"%d copy",op0(p));
				ps_out(buf);
			}
			break;
		case p_index:
			if (op0(p) == 0)
				ps_outs("dup");
			else {
				sprintf(buf,"%d index",op0(p));
				ps_out(buf);
			}
			break;
		case p_roll:
			if (op0(p) == 2)
				ps_outs("exch");
			else {
				sprintf(buf,"%d %d roll",op0(p),op1(p));
				ps_out(buf);
			}
			break;
		case p_xarray_close:
			if (indent) indent--;
		default:
			ps_out0(p->u.op.nm,namelen(p->u.op.nm));
		}
		if (format && find_nmhash(nlnames,p->u.op.nm))
			newline = 1;
		break;
	case p_mark:
		ps_outs("[");
		break;
	case p_bool:
		if(p->u.num)
			ps_outs("true");
		else
			ps_outs("false");
		break;
	case p_null:
		ps_outs("null");
		break;
	case p_proc:
		if (p->u.proc) {
			ps_outs("{");
			if (p->u.proc->next) {
				indent++;
				if (format) ps_nl();
				ps_output0(p->u.proc);
				indent--;
				if (format) ps_nl();
			} else {
				ps_output0(p->u.proc);
				newline = 0;
			}
			ps_outs("}");
		} else if (share && (indent == 0))
			ps_outs("nullproc");
		else
			ps_outs("{}");
		break;
	}
}

void ps_output()
{
	extern postscript *stack[], **sp;
	postscript *p, **q;

	/* these are unfinshed executable arrays */
	for (q = stack ; q < sp ; q++, indent++) {
		ps_output0(*q);
		while ((p = *q) != 0) {
			*q = p->next;
			ps_del(p);
		}
		ps_outs("{");
	}

	ps_output0(ps);
	while ((p = ps) != 0) {
		ps = p->next;
		ps_del(p);
	}

	sp = stack;
}

/*************************************************************************
 * The names in 'nlnames' cause a newline to be inserted after they
 * occur. This is to improve readability of the output.
 */

void nlname(char *str)
{
	add_nmhash(nlnames,str2nm(str,strlen(str)),(void *)1);
}

void destroy_nlnames()
{
	del_nmhash(nlnames);
}

void init_nlnames()
{
	nlname("def");
	nlname("store");
	nlname("put");
	nlname("promote");
	nlname("if");
	nlname("ifelse");
	nlname("for");
	nlname("repeat");
	nlname("loop");
	nlname("forall");
	nlname("gsave");
	nlname("grestore");
	nlname("begin");
	nlname("exec");
	nlname("send");
	nlname("Send");
	nlname("classbegin");
	nlname("$db");
}
