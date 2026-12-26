#include <util.h>
#include <stat.h>

#ifdef DEBUG
/****************************************************************************
 * File:   stat/print.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Print a statement for debugging.
 */

#define INDENT(fp,i)	fprintf(fp,"%.*s",i,"										")
static void print_stat0(FILE *fp, stat *s, int indent)
{
	stat *p;
	branch *b;

	switch (s->flags) {
	case s_stat:
		if (s->u_stat.first) {
			fprintf(fp,"{\n");
			for (p = s->u_stat.first ; p ; p = p->next) {
				INDENT(fp,indent+1);
				print_stat0(fp,p,indent+1);
				fprintf(fp,"\n");
			}
			INDENT(fp,indent);
			fprintf(fp,"}");
		} else
			fprintf(fp,"{}");
		break;
	case s_if:
		fprintf(fp,"if (");
		print_expr(fp,s->u_if.c);
		fprintf(fp,") ");
		print_stat0(fp,s->u_if.t,indent);
		fprintf(fp," else ");
		print_stat0(fp,s->u_if.f,indent);
		break;
	case s_loop:
		fprintf(fp,"while (1) ");
		print_stat0(fp,s->u_loop.b,indent);
		break;
	case s_expr:
		print_expr(fp,s->u_expr.e);
		fprintf(fp,";");
		break;
	case s_return:
		fprintf(fp,"return ");
		if (s->u_expr.e)
			print_expr(fp,s->u_expr.e);
		fprintf(fp,";");
		break;
	case s_exit:
		fprintf(fp,"exit;");
		break;
	case s_forall:
		fprintf(fp,"forall (");
		if (s->u_forall.key)
			fprintf(fp,"%s ",s->u_forall.key->id.nm);
		fprintf(fp,";");
		if (s->u_forall.val)
			fprintf(fp,"%s ",s->u_forall.val->id.nm);
		fprintf(fp,";");
		print_expr(fp,s->u_forall.e);
		fprintf(fp,") ");
		print_stat0(fp,s->u_forall.b,indent);
		break;
	case s_switch:
		fprintf(fp,"switch (");
		print_expr(fp,s->u_switch.e);
		fprintf(fp,") {\n");
		INDENT(fp,indent);
		for (b = s->u_switch.first ; b ; b = b->next) {
			if (b->e) {
				fprintf(fp,"case ");
				print_expr(fp,b->e);
				fprintf(fp,": ");
			} else 
				fprintf(fp,"default: ");
			print_stat0(fp,b->s,indent);
			fprintf(fp,"\n");
			INDENT(fp,indent);
		}
		fprintf(fp,"}");
		break;
	case s_break:
		fprintf(fp,"break;");
		break;
	case s_cont:
		fprintf(fp,"continue ");
		print_expr(fp,s->u_cont.e);
		fprintf(fp,";");
		break;
	case s_for:
		fprintf(fp,"for (; %s %s ",s->u_for.id->id.nm,
				((s->u_for.inc > 0) ? "<=" : ">="));
		print_expr(fp,s->u_for.limit);
		fprintf(fp," ; %s += %g)",s->u_for.id->id.nm,s->u_for.inc);
		print_stat0(fp,s->u_for.b,indent);
		break;
	default:
		fprintf(fp,"<ERROR>");
	}

	fprintf(fp,"<");
	if (s->dead) {
		if (stat_dead(s))
			fprintf(fp,"D");
		else
			fprintf(fp,"d");
	}
	if (stat_returns(s)) fprintf(fp,"r");
	if (stat_breaks(s)) fprintf(fp,"b");
	if (stat_exits(s)) fprintf(fp,"e");
	if (stat_contains(s,s_loop)) fprintf(fp,"l");
	fprintf(fp,"--");
	list_frame(fp,s->input);
	fprintf(fp,">");
}

void print_stat(FILE *fp, stat *s)
{
	print_stat0(fp,s,0);
	fprintf(fp,"\n");
}
#endif
