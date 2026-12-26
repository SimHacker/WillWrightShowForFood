#include <util.h>
#include <ps.h>

/****************************************************************************
 * File:   main.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Optimizer main program.
 * Read and interpret argument.
 */

int optimize = 1;	/* optimize */
int format = 1;		/* format output */
int maxcol = 60;	/* max column */
int comments = 1;	/* include comments */
int hexstr = 0;		/* output strings in hex */
int share = 1;		/* share complex objects */
int indentw = 2;	/* identation width */
int allowq = 1;		/* allow (back)quotes in names and strings */

extern void nlname();
extern void init_nlnames();
extern void destroy_nlnames();
extern void init_opnames();
extern void destroy_opnames();

int main(int argc, char *argv[])
{
	char *prog = argv[0];
	init_nlnames();
	init_opnames();

	while (argc > 1) {
		if ((argc > 2) && (!strcmp(argv[1],"-nl"))) {
			argv++;
			argc--;
			nlname(argv[1]);
		} else if ((argc > 2) && (!strcmp(argv[1],"-col"))) {
			argv++;
			argc--;
			maxcol = max(8,atoi(argv[1]));
		} else if ((argc > 2) && (!strcmp(argv[1],"-ind"))) {
			argv++;
			argc--;
			indentw = max(1,min(8,atoi(argv[1])));
		} else if ((argc > 2) && (!strcmp(argv[1],"-rsrc"))) {
			argv++;
			argc--;
			rsrc_file = argv[1];
		} else if (!strcmp(argv[1],"-raw"))
			format = 0;
		else if (!strcmp(argv[1],"-hex"))
			hexstr = 1;
		else if (!strcmp(argv[1],"-com"))
			comments = 0;
		else if (!strcmp(argv[1],"-share"))
			share = 0;
		else if (!strcmp(argv[1],"-opt")) 
			optimize = 0;
		else if (!strcmp(argv[1],"-q")) 
			allowq = 0;
#ifdef DEBUG
		else if (!strcmp(argv[1],"-v"))
			verbose = 1;
		else if (!strcmp(argv[1],"-debug"))
			debug = 1;
#endif
		else if (!strcmp(argv[1],"-o")) {
			if (argc > 2) {
				if ((freopen(argv[2],"w",stdout)) == NULL) {
					fprintf(stderr,
					"%s: cannot create '%s'",prog,argv[2]);
					exit(1);
				} else {
					argc--;
					argv++;
				}
			} else {
				fprintf(stderr,
					"%s: -o file name missing",prog);
				exit(1);
			}
		} else if (*argv[1] != '-') {
			if ((freopen(argv[1],"r",stdin)) == NULL) {
				fprintf(stderr,
					"%s: cannot open '%s'",prog,argv[1]);
				exit(1);
			}
		} else {
			fprintf(stderr,
				"%s: invalid argument '%s'",prog,argv[1]);
			exit(1);
		}
		argv++;
		argc--;
	}

	ps_input();
	ps_output();
	ps_nl();
	destroy_opnames();
	destroy_nlnames();

#ifdef DEBUG
	if (verbose)
		qlstatistics();
#endif

	exit(0);

	return 0;
}
