/****************************************************************************
 * File:   input/parse.y
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Yacc input parser.
 */

/* tokens with value */
%token IDENT STRING INTEGER REAL TYPENAME ENUMNAME BOOL

/* standard C keywords */
%token WHILE IF DO ELSE FOR TYPEDEF STRUCT INT FLOAT VOID CHAR
%token EXTERN RETURN BREAK SWITCH CASE DEFAULT STATIC ENUM SIZEOF 
%token CLASSNEW COLONCOLON

/* multi character operators */
%token LT GT LE GE EQ NE AND OR INC DEC LSHIFT RSHIFT POINTER
%token ADDEQ SUBEQ MULEQ DIVEQ MODEQ RSHIFTEQ LSHIFTEQ ANDEQ XOREQ OREQ

/* new keywords */
%token BOOLEAN NUL ANY TNAME OPERATOR FORALL CLASSOF CLASS SUPER SELF
%token SEND TO ON

/* operator precedence and associativity */
%nonassoc       ','
%right          '=' ADDEQ SUBEQ MULEQ DIVEQ MODEQ RSHIFTEQ LSHIFTEQ ANDEQ XOREQ OREQ
%left           ':'
%left           '?'
%left           OR
%left           AND
%left           '|'
%left           '^'
%left           '&'
%nonassoc       EQ NE
%nonassoc       '<' '>' LE GE
%left           RSHIFT LSHIFT
%left           '+' '-'
%left           '*' '/' '%'
%nonassoc       DEC
%nonassoc       INC
%right          '~'
%right          '!'
%left		POINTER

%{
#include <util.h>
#include <ctype.h>
#include <parser.h>
#include <typedef.h>
#include <enum.h>
#include <struct.h>
#include <func.h>
#include <class.h>
#include <context.h>

/* hack the parser */
#define	yylex()			scantoken()
#define	yyparse()		parse_prog()
#define	yyerror(str)		syntax_error()
#define YYSTYPE 		parser_token
#define yylval			token
#define yyerrlab		goto YYERRLAB; YYERRLAB
#define yynewstate		goto yynewstate; yynewstate
extern int parse_prog();
extern char yytext[];

#define MAXTMP		128
#define MAXARG		(MAXARGC * 4)

#define push(x)         (*tmp_sp++ = (x))
#define pop()           (*--tmp_sp)
#define pushi(x)        push((void *)x)
#define popi()          ((int)(*--tmp_sp))


#define newid(id,pos,n,t)	(zerobytes(&(id),sizeof(id)),\
				 id.p = (pos), id.nm = (n),\
				 id.type = id.result = (t))

extern int value_computed;

static void *tmp_stack[MAXTMP];
static void **tmp_sp = tmp_stack;

static texpr *switch_type = 0;
static texpr *base_type = 0;

static ident method_class;
static int argc = 0, fargc;
static ident args[MAXARGC], *argv = args, *fargv;

#define begin_argv()	(push(base_type), push(argv),\
			 pushi(argc), argv += argc, argc = 0)
#define end_argv()	(argc = popi(), argv = pop(),\
			 base_type = pop())

static int exprc = 0;
static int exprv = 0;
static expr **exprl = 0; static int maxexprl = 0;

#define begin_exprl()	(pushi(exprv), pushi(exprc),\
			 exprv += exprc, exprc = 0)
#define end_exprl()	(exprc = popi(), exprv = popi())

static int superc = 0;
static name *supers[MAXARG];

#define begin_supers()	(superc = 0)

static enum {
	break_none,
	break_loop,
	break_switch,
} break_type = break_none;

#define begin_break(b)	(pushi(break_type), break_type = (b))
#define end_break()	(break_type = popi())

#define begin_switch(t)	(push(switch_type), switch_type = (t),\
				begin_break(break_switch))
#define end_switch()	(end_break(), switch_type = pop())

%}

%%

/*****************************************************************************
 * 	top level program
 */

program:
	|	program program_declaration
	;

program_declaration:
		declaration		{del_stat($1.s);}
	|	function_definition
	|	method_definition
	|	extern_section
	|	class_definition
	|	semicolon
	;

semicolon:
		';'
	|	error
	;

/*****************************************************************************
 * 	declarations and definitions
 */

declaration_list_opt:				{$$.s = stat_empty(HERE);}
	|	declaration_list_opt declaration{$$.s = stat_concat($1.s,$2.s);}
	;

declaration:
		storage_specifier_opt type_specifier decl_list_opt semicolon
			{$$.s = $3.s;}
	;

function_definition:
		storage_specifier_opt type_specifier function_declarator '{' 
			{if (ctx->decl != decl_normal) 
				report($3.id.p,226,$3.id.nm);
			 define_id((ctx->mode == ctx_class) ?
					store_class : store_global,$3.id);
			 begin_func($3.id,fargc,fargv);}
		statement_body
			{end_func($6.s);}
		'}'
	;

method_definition:
		storage_specifier_opt type_specifier method_declarator '{'
			{if (ctx->decl != decl_normal) 
				report($3.id.p,226,$3.id.nm);
			 begin_method(method_class,$3.id,fargc,fargv);}
		statement_body
			{end_method($6.s);}
		'}'
	;

storage_specifier_opt:		{ctx->decl = decl_normal;}
	| 	EXTERN		{ctx->decl = decl_extern;}
	|	STATIC		{ctx->decl = decl_static;}
	|	OPERATOR	{ctx->decl = decl_operator;}
	|	TYPEDEF		{ctx->decl = decl_typedef;}
	;

extern_section:
		EXTERN STRING '{' {extern_section($2.tok.u.strval);}
	;

/*****************************************************************************
 * declarations
 */

decl_list_opt:				{$$.s = stat_empty(HERE);}
	|	decl_list		{$$.s = $1.s;}
	;

decl_list:
		init_declarator 		{$$.s = $1.s;}
	|	decl_list ',' init_declarator	{$$.s = stat_concat($1.s,$3.s);}
	;

init_declarator:
		declarator initializer_opt
			{$$.s = declare_ident(ctx->decl,$1.id,$2.e);}
	;

initializer_opt:			{$$.e = 0;}
	|	initializer		{$$ = $1;}
	;

initializer:
		'=' expression		{$$ = $2;}
	;

/*****************************************************************************
 * 	declarators
 */

declarator_opt:
		declarator			{$$ = $1;}
	|	abstract_declarator		{$$ = $1;}
	;

declarator:
		pointer_declarator identifier 
			{$$ = $2; $$.id.type = $$.id.result = $1.t;}
	|	function_declarator
			{$$ = $1;}
	;

function_declarator:
		pointer_declarator identifier '('
			{begin_argv();}
		arg_decl_list_opt  ')'
			{
				$$ = $2; $$.id.type = $$.id.result = $1.t;
				set_ident_args(&$$.id,argc,argv);
				fargc = argc; fargv = argv;
				end_argv();
			}
	;

method_declarator:
		pointer_declarator any_identifier COLONCOLON identifier '('
			{begin_argv();}
		arg_decl_list_opt  ')'
			{
				$$ = $4; $$.id.type = $$.id.result = $1.t;
				method_class = $2.id;
				set_ident_args(&$$.id,argc,argv);
				fargc = argc; fargv = argv;
				end_argv();
			}
	;

abstract_declarator:
		pointer_declarator
			{newid($$.id,HERE,0,$1.t);}
	;

pointer_declarator:				{$$.t = base_type;}
	|	pointer_declarator '*'		{$$.t = texpr_ptr($1.t);}
	;

arg_decl_list_opt:
	|	arg_decl_list
	;

arg_decl_list:
		arg_decl
	|	arg_decl_list ',' arg_decl
	;

arg_decl:
		type_specifier declarator_opt	 {argv[argc++] = $2.id;}
	;


/*****************************************************************************
 * types
 */

type_specifier:
		TYPENAME		
			{base_type = find_tdef($1.tok.u.nameval)->id.type;}
	|	INT			{base_type = &te_int;}
	|	FLOAT			{base_type = &te_float;}
	|	BOOLEAN			{base_type = &te_bool;}
	|	CHAR			{base_type = &te_char;}
	|	TNAME			{base_type = &te_name;}
	|	ANY			{base_type = &te_any;}
	|	VOID			{base_type = &te_void;}
	|	enum_specifier		{base_type = $1.t;}
	|	enum_declarator		{base_type = $1.t;}
	|	struct_specifier	{base_type = $1.t;}
	|	class_specifier		{base_type = $1.t;}
	;

/*****************************************************************************
 * enumerated types
 */

enum_declarator:
		ENUM any_identifier		{$$.t = texpr_enum($2.id.nm);}
	;

enum_specifier:
		ENUM any_identifier_opt		{define_enum($2.id.nm);}
		'{' enum_value_list_opt '}'	{$$.t = texpr_enum($2.id.nm);}
	;

enum_value_list_opt:
	|	enum_value_list
	;

enum_value_list:
		enumerator
	|	enum_value_list ',' enumerator

enumerator:
		any_identifier initializer_opt
			{add_enum_value($1.id.nm,$2.e);}
	;

/*****************************************************************************
 * structures
 */

struct_specifier:
		STRUCT any_identifier	
			{$$.t = texpr_struct($2.id.nm);}
	|	STRUCT any_identifier_opt 
			{begin_argv();}
		'{' member_list_opt '}'
			{
				$2.id = define_struct($2.id,argc,argv);
				end_argv();
				$$.t = texpr_struct($2.id.nm);
			}
	;

member_list_opt:
	|	member_list_opt member_declaration
	;

member_declaration:
		type_specifier member_decl_list_opt semicolon
	;

member_decl_list_opt:
	|	member_decl_list
	;

member_decl_list:
		member_decl
	|	member_decl_list ',' member_decl
	;

member_decl:
		declarator	{argv[argc++] = $1.id;}
	;

/*****************************************************************************
 * class declaration
 */

class_specifier:
		CLASS any_identifier
			{$$.t = texpr_class($2.id.nm);}
	;

class_definition:
		storage_specifier_opt CLASS any_identifier 
		super_class_specifier_opt '{' 
			{begin_class(ctx->decl,$3.id.p,$3.id.nm,superc,supers);}
		class_member_list_opt 
			{end_class();}
		'}' semicolon
	;

super_class_specifier_opt:	{begin_supers();}
	| 	super_class_specifier
	;

super_class_specifier:
		':' 		{begin_supers();}
		super_class_specifier_list
	;

super_class_specifier_list:
		any_identifier		{supers[superc++] = $1.id.nm;}
	|	super_class_specifier_list ',' any_identifier
					{supers[superc++] = $3.id.nm;}
	;

class_member_list_opt:
	|	class_member_list_opt program_declaration
	;

/*****************************************************************************
 * identifiers
 */

identifier_opt:			{newid($$.id,HERE,0,&te_any);}
	|	identifier	{$$ = $1;}
	;

identifier:
		IDENT	{newid($$.id,$1.tok.p,$1.tok.u.nameval,&te_any);}
	;

any_identifier_opt:		{newid($$.id,HERE,0,&te_any);}
	|	any_identifier	{$$ = $1;}
	;

any_identifier:
		IDENT
			{newid($$.id,$1.tok.p,$1.tok.u.nameval,&te_any);}
	|	TYPENAME
			{newid($$.id,$1.tok.p,$1.tok.u.nameval,&te_any);}
	|	ENUMNAME
			{newid($$.id,$1.tok.p,$1.tok.u.nameval,&te_any);}
	;

/*****************************************************************************
 * statements
 */

compound_statement:
		'{' statement_body '}'		{$$.s = $2.s;}
	;

statement_body:
		declaration_list_opt statement_list_opt 
			{$$.s = stat_concat($1.s,$2.s);}
	;

statement_list_opt:				{$$.s = stat_empty(HERE);}
	|	statement_list_opt statement	{$$.s = stat_concat($1.s,$2.s);}
	;

statement:
		compound_statement		
			{$$ = $1;}
	|	void_expr_opt semicolon
			{$$.s = stat_expr($2.tok.p,$1.e);}
	|	IF '(' bool_expression ')' statement
			{$$.s = stat_if($1.tok.p,
				$3.e,$5.s,stat_empty($1.tok.p));}
	|	IF '(' bool_expression ')' statement ELSE statement
			{$$.s = stat_if($1.tok.p,$3.e,$5.s,$7.s);}
	|	WHILE '(' bool_expression ')' loop_statement
			{$$.s = stat_while($1.tok.p,$3.e,$5.s);}
	|	DO loop_statement WHILE '(' expression ')' semicolon
			{$$.s = stat_do_while($1.tok.p,$5.e,$2.s);}
	|	FOR '(' void_expr_opt ';' bool_expr_opt ';' void_expr_opt ')' 
				loop_statement
			{$$.s = stat_for($1.tok.p,$3.e,$5.e,$7.e,$9.s);}
	|	FORALL '(' identifier_opt ';' identifier_opt ';' expression ')' 
				loop_statement
			{$$.s = stat_forall($1.tok.p,$3.id.nm,
					$5.id.nm,$7.e,$9.s);}
	|	SWITCH '(' expression ')' 
			{begin_switch($3.e->type->real);}
		'{' switch_labels '}'
			{
				$$.s = stat_switch($1.tok.p,$3.e,$7.b);
				end_switch();
			}
	|	BREAK semicolon
			{switch (break_type) {
			 case break_loop:
				$$.s = stat_exit($1.tok.p);
				break;
			 case break_switch:
				$$.s = stat_break($1.tok.p);
				break;
			 default:
				report($1.tok.p,204);
				$$.s = stat_empty(HERE);
			}}
	|	RETURN expr_opt semicolon
			{$$.s = stat_return($1.tok.p,ctx->func.result,$2.e);}
	|	SEND 	{begin_exprl();}
		any_identifier message_args_opt TO target semicolon
			{expr *args[3];
			identifier *id;

			if (id = find_ident(s2nm("Send"))) {
				args[0] = expr_array(exprc,exprl + exprv); 
				args[1] = expr_name($3.id.nm);
				args[2] = $6.e;
				$$.s = stat_expr($1.tok.p,expr_func(expr_id(id),3,args));
			} else {
				$$.s = stat_empty($1.tok.p);
				report($1.tok.p,210,"Send");
			}
			 end_exprl();}
	;

message_args_opt:	
	|	'(' expr_list_opt ')'
	;

target:		expression	{$$ = $1;};
	|	expression ON expression
				{expr *args[2];
				 identifier *id;
				 if (id = find_ident(s2nm("FindObject"))) {
					args[0] = $3.e;
					args[1] = $1.e;
					$$.e = expr_func(expr_id(id),2,args);
				 } else {
					$$.e = expr_null();
					report($2.tok.p,210,"FindObject");
				}}
	;

loop_statement:
			{begin_break(break_loop);}
		statement
			{$$ = $2; end_break();}
	;

switch_labels:		{$$.b = 0;}
	|	switch_labels switch_label
			{
				register branch **b;
				$$.b = $1.b;
				for (b = &$$.b ; *b ; b = &(*b)->next);
				*b = $2.b;
			}

switch_label:
		DEFAULT ':' statement_list_opt
			{$$.b = stat_branch($1.tok.p,switch_type,0,$3.s);}
	|	CASE expression ':' statement_list_opt
			{$$.b = stat_branch($1.tok.p,switch_type,$2.e,$4.s);}
	;

/*****************************************************************************
 * expressions
 */

void_expr_opt:				{$$.e = 0;}
	|	expression		{$$.e = expr_to_void($1.e);
					 if (value_computed)
						report(HERE,208);
					}
	;

bool_expr_opt:				{$$.e = expr_bool(1);}
	|	bool_expression		{$$.e = $1.e;}
	;

bool_expression:
		expression	
			{$$.e = expr_cast_implicit(&te_bool,$1.e);}
	;
	

expr_opt:				{$$.e = 0;}
	|	expression		{$$ = $1;}
	;

expression:
		expr			{$$ = $1;}
	|	expression ',' expr	{$$.e = expr_comma($1.e,$3.e);}
	;

expr:
		term			{$$ = $1;}
	|	primary '=' expr	{$$.e = expr_assign($1.e,$3.e);}
	|	primary SUBEQ expr	{$$.e = expr_assign_sub($1.e,$3.e);}
	|	primary ADDEQ expr	{$$.e = expr_assign_add($1.e,$3.e);}
	|	primary MULEQ expr	{$$.e = expr_assign_mul($1.e,$3.e);}
	|	primary DIVEQ expr	{$$.e = expr_assign_div($1.e,$3.e);}
	|	primary MODEQ expr	{$$.e = expr_assign_mod($1.e,$3.e);}
	|	primary RSHIFTEQ expr	{$$.e = expr_assign_rshift($1.e,$3.e);}
	|	primary LSHIFTEQ expr	{$$.e = expr_assign_lshift($1.e,$3.e);}
	|	primary ANDEQ expr	{$$.e = expr_assign_and($1.e,$3.e);}
	|	primary XOREQ expr	{$$.e = expr_assign_xor($1.e,$3.e);}
	|	primary OREQ expr	{$$.e = expr_assign_or($1.e,$3.e);}
	|	expr OR expr		{$$.e = expr_or($1.e,$3.e);}
	|	expr AND expr		{$$.e = expr_and($1.e,$3.e);}
	|	expr '|' expr		{$$.e = expr_bitor($1.e,$3.e);}
	|	expr '^' expr		{$$.e = expr_bitxor($1.e,$3.e);}
	|	expr '&' expr		{$$.e = expr_bitand($1.e,$3.e);}
	|	expr EQ expr		{$$.e = expr_eq($1.e,$3.e);}
	|	expr NE expr		{$$.e = expr_ne($1.e,$3.e);}
	|	expr GE expr		{$$.e = expr_ge($1.e,$3.e);}
	|	expr LE expr		{$$.e = expr_le($1.e,$3.e);}
	|	expr '>' expr		{$$.e = expr_gt($1.e,$3.e);}
	|	expr '<' expr		{$$.e = expr_lt($1.e,$3.e);}
	|	expr LSHIFT expr	{$$.e = expr_lshift($1.e,$3.e);}
	|	expr RSHIFT expr	{$$.e = expr_rshift($1.e,$3.e);}
	|	expr '-' expr		{$$.e = expr_sub($1.e,$3.e);}
	|	expr '+' expr		{$$.e = expr_add($1.e,$3.e);}
	|	expr '%' expr		{$$.e = expr_mod($1.e,$3.e);}
	|	expr '/' expr		{$$.e = expr_div($1.e,$3.e);}
	|	expr '*' expr		{$$.e = expr_mul($1.e,$3.e);}
	|	expr '?' expr ':' expr  {$$.e = expr_cond($1.e,$3.e,$5.e);}
	;

term:
		primary		
			{$$ = $1;
			 if (($1.e->flags == e_id) && $1.e->u_id->operator) {
				/* call of operator with no arguments */
				identifier *p;
				for (p = $1.e->u_id ; p ; p = p->collision)
					if (!p->id.argc) break;
				if (p) {
					$1.e->u_id = p;
					$$.e = expr_func($1.e,0,exprl);
				} else
					report(HERE,209,$1.e->u_id->id.nm);
			 }
			}
	|	'~' term		{$$.e = expr_bitnot($2.e);}
	|	'!' term		{$$.e = expr_not($2.e);}
	|	'-' term		{$$.e = expr_neg($2.e);}
	|	primary DEC 		{$$.e = expr_post_dec($1.e);}
	|	primary INC 		{$$.e = expr_post_inc($1.e);}
	|	DEC primary		{$$.e = expr_pre_dec($2.e);}
	|	INC primary		{$$.e = expr_pre_inc($2.e);}
	|	'(' type_specifier abstract_declarator ')' expr	%prec '*'
				{$$.e = expr_cast_explicit($3.id.type,$5.e);}
	;

primary:
		lvalue			{$$.e = $1.e;}
	|	'(' expression ')'	{$$.e = $2.e;}
	|	NUL			{$$.e = expr_null();}
	|	INTEGER			{$$.e = expr_int($1.tok.u.intval);}
	|	REAL			{$$.e = expr_float($1.tok.u.realval);}
	|	STRING			{$$.e = expr_string($1.tok.u.strval);}
	|	BOOL			{$$.e = expr_bool($1.tok.u.boolval);}
	|	'/'			{$$.e = expr_name(scanname());}
	|	ENUMNAME			
		{$$.e = expr_int(find_enum_value($1.tok.u.nameval)->value);}
	|	SELF
			{
				if (!ctx->self) {
					report($1.tok.p,302);
					$$.e = expr_error();
				} else
					$$.e = expr_id(ctx->self->selfvar);
			}
	|	'[' 	{begin_exprl();}
		expr_list_opt ']'	
			{$$.e = expr_array(exprc,exprl + exprv); end_exprl();}
	|	primary '(' 	{begin_exprl();}
		expr_list_opt ')'
		{$$.e = expr_func($1.e,exprc,exprl + exprv); end_exprl();}
	|	CLASSNEW  any_identifier '('	{begin_exprl();}
		expr_list_opt ')'
			{$$.e = expr_new($2.id,exprc,exprl + exprv); end_exprl();}
	|	SIZEOF '(' expression ')'	
			{$$.e = expr_sizeof($3.e);}
	|	SIZEOF '(' type_specifier abstract_declarator ')'
			{$$.e = expr_sizeof_texpr($4.id.type);}
	|	CLASSOF '(' expression ')'
			{$$.e = expr_classof($3.e);}
	|	CLASSOF '(' type_specifier abstract_declarator ')'
			{$$.e = expr_classof_texpr($4.id.type);}
	;

lvalue:
		identifier
			{
				identifier *id;
				if (id = find_ident($1.id.nm))
					$$.e = expr_id(id);
				else {
					report($1.id.p,210,$1.id.nm);
					$$.e = expr_error();
				}
			}
	|	primary '[' expression ']'
			{$$.e = expr_index($1.e,$3.e);}
	|	primary '.' IDENT	
			{$$.e = expr_dot($1.e,expr_name($3.tok.u.nameval));}
	|	primary POINTER IDENT
			{$$.e = expr_ptr($1.e,expr_name($3.tok.u.nameval));}
	|	SUPER POINTER IDENT
			{
				if (!ctx->self) {
					report($1.tok.p,305);
					$$.e = expr_error();
				} else {
					texpr *t = find_super_class_type(
						ctx->self,$3.tok.u.nameval);
					if (!t) {
						report($1.tok.p,313,
							ctx->self->id.nm,
							$3.tok.u.nameval);
						$$.e = expr_error();
					} else {
						$$.e = expr_ptr(
					  expr_cast_implicit(t,
					   expr_id(ctx->self->supervar)),
					    expr_name($3.tok.u.nameval));
					}
				}
			}
	;

/*****************************************************************************
 * expression list
 */

expr_list_opt:
	|	expr_list
	;

expr_list:
		expr_list_element
	|	expr_list ',' expr_list_element
	;

expr_list_element:
		expr		{
			if ((exprv + exprc) >= maxexprl) {
				int newmaxexprl = max(MAXARG,maxexprl<<1);
				expr **newexprl = NEW(expr *,newmaxexprl);
				if (exprl) {
					copybytes(newexprl,exprl,
						maxexprl * sizeof(expr *));
					DELETE(exprl);
				}
				maxexprl = newmaxexprl;
				exprl = newexprl;
			}
			exprl[exprv + exprc++] = $1.e;
		}
	;

%%

static void syntax_error()
{
	if (isprint(*yytext))
		report(HERE,107,yytext);
	else
		report(HERE,108);
}

int parse_program()
{
	return parse_prog();
}
