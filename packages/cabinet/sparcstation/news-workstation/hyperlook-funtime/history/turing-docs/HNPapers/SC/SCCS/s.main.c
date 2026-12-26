h06025
s 00000/00000/00085
d D 1.4 91/06/12 19:39:52 tim 4 3
c Graphical version w/ multiple sheets and vars
e
s 00006/00001/00079
d D 1.3 91/06/03 12:11:58 tim 3 2
c Graphical working version w/ references
e
s 00015/00001/00065
d D 1.2 91/05/14 23:30:11 tim 2 1
c First graphics version
e
s 00066/00000/00000
d D 1.1 91/05/12 12:12:52 tim 1 0
c date and time created 91/05/12 12:12:52 by tim
e
u
U
f e 0
t
T
I 1
D 2
/* %Z%%M% %I% %G% Tim NIblett */
E 2
I 2
/* %Z%%M% %I% %G% Tim Niblett */
E 2

I 3
#define GRAPHICS
E 3
#include <stdio.h>
#include <string.h>
I 2
#ifdef GRAPHICS
#include <hypernews.h>
#include <cdisp.h>
#endif
E 2
#include "spread.h"
#include "funcs.h"
#include "values.h"
#include "cell.h"


Cell ***tbl;
I 3
hash_entry **tables;

E 3
Table *main_table;
int parse_error = 0;

char line[MAXLINE];
int linelim = 0;
extern int fileio;

I 2
#ifdef GRAPHICS
extern void graph_main();
#endif

E 2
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

I 2
extern void graph_main();

E 2
main()
{
	Exp *v[2];
	Value res;
	int ret;
	char *date_string();
	long to_julian(long, long, long);
	
D 3
	main_table = new_table(MAXR, MAXC);
E 3
I 3
	hash_init(&tables);
	main_table = new_table("main", MAXR, MAXC);
E 3
	init_funs();
I 2
#ifdef GRAPHICS
	graph_main();
#else
E 2
	fileio = 1;
	printf("Evaluator\n\n");
	printf("?- ");
	while (getline(stdin,line, 1000) != EOF) {
		linelim = 0;
		if (strlen(line))
			 yyparse();
I 3
		update_all_cells();
E 3
		printf("?- ");
	}
I 2
#endif
E 2
	exit(0);
}
E 1
