/*  @(#)convidx.lex 1.1 12/13/89 Tim Niblett (Copyright the Turing Institute 1989) */
/* lex % && cc lex.yy.c -ll -o convidx */
%%
s-.*$	{printf("\001\002%s\001\001", yytext);}
\n|.	{printf("%s", yytext);}
%%
main(argc, argv)
int argc;
char **argv;
{
	yyin = stdin;
	yylex();
	exit(0);
}
