h40805
s 00000/00000/00108
d D 1.4 91/06/12 19:40:10 tim 4 3
c Graphical version w/ multiple sheets and vars
e
s 00016/00007/00092
d D 1.3 91/06/03 12:12:14 tim 3 2
c Graphical working version w/ references
e
s 00003/00004/00096
d D 1.2 91/05/14 23:30:28 tim 2 1
c First graphics version
e
s 00100/00000/00000
d D 1.1 91/05/12 12:13:05 tim 1 0
c date and time created 91/05/12 12:13:05 by tim
e
u
U
f e 0
t
T
I 1
/* %Z%%M% %I% %G% Copyright Tim Niblett 1990 */


%{

#include <stdio.h>
#include <malloc.h>
I 3
#include <hypernews.h>
E 3
#include "spread.h"
#include "funcs.h"
#include "values.h"
#include "blocks.h"
#include "expr.h"
#include "decompile.h"
D 2
#include "execute.h"
E 2
#include "io.h"
#include "edit.h"
I 3
#include "cdisp.h"
E 3
%}

%start command


%union {
	char *str;
	double d;
	Exp *e;
	Exp **ep;
	CellRef r;
}

D 3
%token LET DELETE INSERT CLEAR COPY PASTE DISPLAY FORMAT ALIAS NOVAL
%token FORMAT READ WRITE
E 3
I 3
%token LET DELETE INSERT CLEAR COPY PASTE DISPLAY ALIAS NOVAL
%token FORMAT READ WRITE CREATE VISIT
E 3

%token <str> ID STR
%token <d> NUMBER

%type <e> expr 
%type <ep> args arglist 
%type <r> cellref 
%type <d> number

%left '+' '-'
%left '*' '/'
%left '#'

%%

D 2
command	: cellref '=' expr ';'		{ assign(main_table, $1, $3); }
	| LET cellref '=' expr ';'	{ assign(main_table, $2, $4); }
E 2
I 2
D 3
command	: cellref '=' expr ';'		{ assign(main_table, $1, rel($1, $3)); }
	| LET cellref '=' expr ';'	{ assign(main_table, $2, rel($2, $4)); }
E 3
I 3
command	: cellref '=' expr ';'		{ assign($1, shift_exp($3, cellr($1))); }
        | CREATE ID ';'                 { new_table($2, MAXR, MAXC); }
        | VISIT ID ';'                  { visit_table($2); init_sheet();}
	| LET cellref '=' expr ';'	{ assign($2, shift_exp($4, cellr($2))); }
        | ALIAS ID cellref ';'          { alias($2, (char *)0, $3); }
        | ALIAS ID ID cellref ';'       { alias($2, $3, $4); }
E 3
E 2
	| DISPLAY cellref ';'		{ print_value($2); }
	| COPY cellref cellref ';'	{ copy_cell($2, $3); }
D 3
	| DELETE cellref ';'		{ delete_cell($2, SHIFT_DOWN); }
D 2
	| INSERT cellref ';'		{ insert_cells($2,SHIFT_DOWN); }
E 2
I 2
	| INSERT cellref ';'		{ insert_cell($2,SHIFT_DOWN); }
E 2
	| READ STR ';'			{ readfile($2); }
E 3
I 3
	| DELETE cellref ';'		{ delete_cells($2, SHIFT_DOWN); }
	| INSERT cellref ';'		{ insert_cells($2,SHIFT_DOWN); }
	| READ STR ';'			{ readfile($2); init_sheet();}
E 3
	| WRITE STR ';'			{ writefile($2, main_table); }
I 3
        | FORMAT cellref STR ';'        { format_cell($2, $3); }
E 3
	| error ';'
	;

expr	: '(' expr ')'		{ $$ = $2; }
	| expr '+' expr		{ $$ = expr("+", epair($1,$3)); }
	| expr '-' expr		{ $$ = expr("-", epair($1,$3)); }
	| expr '*' expr		{ $$ = expr("*", epair($1,$3)); }
	| expr '/' expr		{ $$ = expr("/", epair($1,$3)); }
	| cellref		{ $$ = vexp($1); }
I 3
        | '!' ID                { $$ = aexp($2, cellmake(0,0)); }
        | '!' ID '@' cellref    { $$ = aexp($2, $4); }
E 3
	| ID '(' args ')'	{ $$ = expr($1, $3); }
	| number		{ $$ = nexp($1); }
	| STR			{ $$ = sexp($1); }
	;

args	:			{ $$ = (Exp **)0; }
	| arglist		{ $$ = $1; }
	;

arglist	: expr			{ $$ = elist($1); }
	| arglist ',' expr	{ $$ = eadd($1, $3); }
	;

cellref	: ID			{ $$ = cellref($1); }
	;


number	: '+' NUMBER	%prec '#'	{ $$ = $2; }
	| '-' NUMBER	%prec '#'	{ $$ = -$2; }
	| NUMBER			{ $$ = $1; }
	;
%%
#include "lex.yy.c"

/*	Define yyerror
 */

int yyerror()
{
	 parse_error = 1;
	 fprintf(stderr, "Error: %s\n", line);
	 /* yyerrok; */
}




E 1
