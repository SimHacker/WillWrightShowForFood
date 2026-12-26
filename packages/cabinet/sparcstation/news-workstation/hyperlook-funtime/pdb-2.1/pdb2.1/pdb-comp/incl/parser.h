#ifndef _parser_
#define _parser_

/****************************************************************************
 * File:   incl/parser.h
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Parser declarations
 */

#include <scanner.h>
#include <texpr.h>
#include <expr.h>
#include <ident.h>
#include <stat.h>

typedef union {
	scanner_token 		tok;
	name			*nm;
	texpr			*t;
	expr			*e;
	ident			id;
	stat			*s;
	branch			*b;
} parser_token;

extern int parse_program();

#endif
