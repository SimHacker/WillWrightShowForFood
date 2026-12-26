/* %Z%%M% %I% %G% Tim Niblett */

#define GRAPHICS
#include <stdio.h>
#include <string.h>
#ifdef GRAPHICS
#include <hypernews.h>
#include <cdisp.h>
#endif
#include "spread.h"
#include "funcs.h"
#include "values.h"
#include "cell.h"


Cell ***tbl;
hash_entry **tables;

Table *main_table;
int parse_error = 0;

char line[MAXLINE];
int linelim = 0;
extern int fileio;

#ifdef GRAPHICS
extern void graph_main();
#endif

yywrap()
{
	return(1);
}

int getline(FILE *fp, char line[], int lim)
{
	int c, i = 0;

	while (--lim > 0 && (c = getc(fp)) != EOF && c != '\n')
		line[i++] = c;
	line[i] = '\0';
	if (c == EOF)
		return(EOF);
	return i;
}

void sizes(void)
{
	printf("Value\t= %d\n", sizeof(Value));
	printf("Cell\t= %d\n", sizeof(Cell));
	printf("Var\t= %d\n", sizeof(Var));
	printf("Fun\t= %d\n", sizeof(Fun));
	printf("Exp\t= %d\n", sizeof(Exp));

}

extern void graph_main();

main()
{
	Exp *v[2];
	Value res;
	int ret;
	char *date_string();
	long to_julian(long, long, long);
	
	hash_init(&tables);
	main_table = new_table("main", MAXR, MAXC);
	init_funs();
#ifdef GRAPHICS
	graph_main();
#else
	fileio = 1;
	printf("Evaluator\n\n");
	printf("?- ");
	while (getline(stdin,line, 1000) != EOF) {
		linelim = 0;
		if (strlen(line))
			 yyparse();
		update_all_cells();
		printf("?- ");
	}
#endif
	exit(0);
}
