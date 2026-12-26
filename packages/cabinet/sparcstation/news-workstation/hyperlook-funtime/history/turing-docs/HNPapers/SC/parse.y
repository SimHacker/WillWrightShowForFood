/* %Z%%M% %I% %G% Copyright Tim Niblett 1990 */


%{

#include <stdio.h>
#include <malloc.h>
#include <hypernews.h>
#include "spread.h"
#include "funcs.h"
#include "values.h"
#include "blocks.h"
#include "expr.h"
#include "decompile.h"
#include "io.h"
#include "edit.h"
#include "cdisp.h"
%}

%start command


%union {
	char *str;
	double d;
	Exp *e;
	Exp **ep;
	CellRef r;
}

%token LET DELETE INSERT CLEAR COPY PASTE DISPLAY ALIAS NOVAL
%token FORMAT READ WRITE CREATE VISIT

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

command	: cellref '=' expr ';'		{ assign($1, shift_exp($3, cellr($1))); }
        | CREATE ID ';'                 { new_table($2, MAXR, MAXC); }
        | VISIT ID ';'                  { visit_table($2); init_sheet();}
	| LET cellref '=' expr ';'	{ assign($2, shift_exp($4, cellr($2))); }
        | ALIAS ID cellref ';'          { alias($2, (char *)0, $3); }
        | ALIAS ID ID cellref ';'       { alias($2, $3, $4); }
	| DISPLAY cellref ';'		{ print_value($2); }
	| COPY cellref cellref ';'	{ copy_cell($2, $3); }
	| DELETE cellref ';'		{ delete_cells($2, SHIFT_DOWN); }
	| INSERT cellref ';'		{ insert_cells($2,SHIFT_DOWN); }
	| READ STR ';'			{ readfile($2); init_sheet();}
	| WRITE STR ';'			{ writefile($2, main_table); }
        | FORMAT cellref STR ';'        { format_cell($2, $3); }
	| error ';'
	;

expr	: '(' expr ')'		{ $$ = $2; }
	| expr '+' expr		{ $$ = expr("+", epair($1,$3)); }
	| expr '-' expr		{ $$ = expr("-", epair($1,$3)); }
	| expr '*' expr		{ $$ = expr("*", epair($1,$3)); }
	| expr '/' expr		{ $$ = expr("/", epair($1,$3)); }
	| cellref		{ $$ = vexp($1); }
        | '!' ID                { $$ = aexp($2, cellmake(0,0)); }
        | '!' ID '@' cellref    { $$ = aexp($2, $4); }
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




