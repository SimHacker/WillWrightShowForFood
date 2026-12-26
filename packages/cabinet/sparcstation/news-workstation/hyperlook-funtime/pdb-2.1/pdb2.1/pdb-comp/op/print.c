#include <util.h>
#include <expr.h>

#ifdef DEBUG
/*********************************************************************
 * File:   op/print.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Printing operator expressions for debugging
 */

void print_infix(operator *op, register expr *e, FILE *fp)
{
	print_expr(fp,e->u_op.argv[0]);
	fprintf(fp," %s ",op->name);
	print_expr(fp,e->u_op.argv[1]);
}

void print_prefix(operator *op, register expr *e, FILE *fp)
{
	fprintf(fp,"%s ",op->name);
	print_expr(fp,e->u_op.argv[0]);
}

void print_postfix(operator *op, register expr *e, FILE *fp)
{
	print_expr(fp,e->u_op.argv[0]);
	fprintf(fp," %s",op->name);
}

void print_cond(operator *op, register expr *e, FILE *fp)
{
	print_expr(fp,e->u_op.argv[0]);
	fprintf(fp," ? ");
	print_expr(fp,e->u_op.argv[1]);
	fprintf(fp," : ");
	print_expr(fp,e->u_op.argv[2]);
}

void print_index(operator *op, register expr *e, FILE *fp)
{
	print_expr(fp,e->u_op.argv[0]);
	fprintf(fp,"[");
	print_expr(fp,e->u_op.argv[1]);
	fprintf(fp,"]");
}
#endif
