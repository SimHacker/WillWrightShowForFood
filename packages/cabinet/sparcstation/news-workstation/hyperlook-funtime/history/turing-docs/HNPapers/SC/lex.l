%{
/* %Z%%M% %I% %G% Tim NIblett */
	char *allocstr();
	extern char line[];
	extern int linelim;
#undef YY_INPUT
#define YY_INPUT(buf,result,max_size)\
	result = ((buf[0] = line[linelim++]) == '\0'? (yy_init=1,YY_NULL) : 1);
%}

A	[A-Za-z_$`]
B	[A-Za-z_0-9$]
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
create                  {return(CREATE);}
visit                   {return(VISIT);}
{A}{B}*                 {yylval.str = allocstr(yytext); return(ID);}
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
\!                      return('!');
\@                      return('@');
%%


char *allocstr(str)
char *str;
{
	char *s = (char *)malloc(strlen(str)+1);
	strcpy(s, str);
	return(s);
}

