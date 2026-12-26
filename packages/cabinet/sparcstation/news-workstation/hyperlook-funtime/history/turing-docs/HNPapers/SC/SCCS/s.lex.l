h08701
s 00000/00000/00066
d D 1.4 91/06/12 19:40:09 tim 4 3
c Graphical version w/ multiple sheets and vars
e
s 00007/00003/00059
d D 1.3 91/06/03 12:12:13 tim 3 2
c Graphical working version w/ references
e
s 00000/00000/00062
d D 1.2 91/05/14 23:30:27 tim 2 1
c First graphics version
e
s 00062/00000/00000
d D 1.1 91/05/12 12:13:05 tim 1 0
c date and time created 91/05/12 12:13:05 by tim
e
u
U
f e 0
t
T
I 1
%{
/* %Z%%M% %I% %G% Tim NIblett */
	char *allocstr();
	extern char line[];
	extern int linelim;
#undef YY_INPUT
#define YY_INPUT(buf,result,max_size)\
	result = ((buf[0] = line[linelim++]) == '\0'? (yy_init=1,YY_NULL) : 1);
%}

D 3
A	[A-Za-z_]
B	[A-Za-z_0-9]
E 3
I 3
A	[A-Za-z_$`]
B	[A-Za-z_0-9$]
E 3
D	[0-9]
E	[Ee][+-]?{D}+
NOTSTR		[a-zA-Z0-9!@#$%^&*()_\-+={}\[\]:;\'\<\>,\.?\/\|\~\` \t\n]
%%
let			{return(LET);}
delete			{return(DELETE);}
insert			{return(INSERT);}
clear			{return(CLEAR);}
copy			{return(COPY);}
paste			{return(PASTE);}
display			{return(DISPLAY);}
format			{return(FORMAT);}
alias			{return(ALIAS);}
null			{return(NOVAL);}
read			{return(READ);}
write			{return(WRITE);}
format			{return(FORMAT);}
D 3
{A}{B}*			{yylval.str = allocstr(yytext); return(ID);}
E 3
I 3
create                  {return(CREATE);}
visit                   {return(VISIT);}
{A}{B}*                 {yylval.str = allocstr(yytext); return(ID);}
E 3
{D}+		|
{D}+"."{D}*	|
{D}*"."{D}+	|
{D}+{E}		|
{D}*"."{D}+{E}	{sscanf(yytext,"%lf",&yylval.d); return(NUMBER);}
\"({NOTSTR}|(\\.))*\"	{ yytext[yyleng-1] = '\0';
			  yylval.str = allocstr(yytext+1);
			  return(STR);
			}
[ \t\n]*		{}

\+			return('+');
\-			return('-');
\*			return('*');
\/			return('/');
\(			return('(');
\)			return(')');
\,			return(',');
\:			return(':');
\;			return(';');
\=			return('=');
I 3
\!                      return('!');
\@                      return('@');
E 3
%%


char *allocstr(str)
char *str;
{
	char *s = (char *)malloc(strlen(str)+1);
	strcpy(s, str);
	return(s);
}

E 1
