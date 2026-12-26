%{
#include <util.h>
#include <ps.h>

/****************************************************************************
 * File:   scan.l
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * PDB-opt PostScript input scanner.
 * The tokens recognized by this scanner should match the
 * NeWS PostScript scanner as close as possible.
 * The scanner has 3 states:
 *	<P>	program
 *	<S>	string
 *	<H>	hex string
 */

/* fix lex */
#define yylineno	inputln
#define yywrap() 	1
#define MAXSTRLEN	1024

/* the string buffer */
#define add_str(c)	\
	(((strptr - strbuf) >= strcnt) ? str_grow(c) : (*strptr++ = (c)))

extern int allowq;

static char *strbuf = 0, *strptr = 0;
static int strcnt = 0;
static int strdepth = 0;

static char str_grow(char c)
{
	char *buf;

	strcnt = max(strcnt<<1,512);
	buf = NEW(char,strcnt);
	copybytes(buf,strbuf,strptr-strbuf);
	strptr = buf + (strptr - strbuf);
	DELETE(strbuf);
	strbuf = buf;
	return add_str(c);
}

%}
%START		P S H
NC		[^ \t\n%/(<\{\}[\]]
OC		[0-7]
HC		[0-9a-fA-F]
%%

<P>[ \t\n]	;

<P>\%[^\n]*\n	ps_comment(yyleng-2,yytext+1);
<P>^\)[^\n]*\n	ps_bypass(yyleng-2,yytext+1);

<P>\<		{strptr = strbuf; BEGIN H;}
<P>\(		{strptr = strbuf; strdepth = 0; BEGIN S;}

<P>\{		ps_begin_xarray();
<P>\}		ps_end_xarray();
<P>\[		ps_mark();
<P>\]		ps_xname(s2nm("]"));

<P>\/\/{NC}*	{
			if (allowq && (yyleng >= 4) &&
			    (yytext[2] == '`') && (yytext[yyleng-1] == '`')) {
				yytext[2] = '/';
				ps_xname0(str2nm(yytext+1,yyleng-2));
			} else
				ps_xname0(str2nm(yytext,yyleng));
		}
<P>\/{NC}*	{
			if (allowq && (yyleng >= 3) &&
			    (yytext[1] == '`') && (yytext[yyleng-1] == '`'))
				ps_name(str2nm(yytext+2,yyleng-3));
			else
				ps_name(str2nm(yytext+1,yyleng-1));
		}

<P>[+\-]?[0-9]+([eE][\-]?[0-9]+)?		ps_num(atof(yytext));
<P>[+\-]?[0-9]*\.[0-9]*([eE][\-]?[0-9]+)?	ps_num(atof(yytext));
<P>[0-9]+#[0-9a-zA-Z]+	\
		{
			char *p;
			for (p = yytext ; *p != '#' ; p++);
			*p++ = '\0';
			ps_num(strtol(p,0,atoi(yytext)));
		}
<P>{NC}+	{
			if (allowq && (yyleng >= 2) &&
			    (yytext[0] == '`') && (yytext[yyleng-1] == '`'))
				ps_xname(str2nm(yytext+1,yyleng-2));
			else
				ps_xname(str2nm(yytext,yyleng));
		}
<P>.		{}

<S>\)		{
			if (strdepth-- > 0) 
				add_str(')'); 
			else {
				ps_str(strptr-strbuf,strbuf);
				BEGIN P;
			}
		}
<S>\(		{strdepth++; add_str('(');}
<S>\\\n		;
<S>\\n		add_str('\n');
<S>\n		add_str('\n');
<S>\\f		add_str('\f');
<S>\\t		add_str('\t');
<S>\\r		add_str('\r');
<S>\\b		add_str('\b');
<S>\\\\		add_str('\\');
<S>\\\(		add_str('(');
<S>\\\)		add_str(')');
<S>\\{OC}{OC}{OC}	add_str(strtol(yytext+1,0,8));
<S>.		add_str(*yytext);

<H>\>		{ps_str(strptr-strbuf,strbuf);BEGIN P;}
<H>[ \t\n]	;
<H>{HC}{HC}	add_str(strtol(yytext,0,16));
<H>.		{}

%%

void ps_input()
{
	BEGIN P;
	yylex();
}
