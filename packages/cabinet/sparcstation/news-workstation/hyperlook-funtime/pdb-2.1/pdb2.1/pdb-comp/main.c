#include <util.h>
#include <func.h>
#include <scanner.h>
#include <parser.h>
#include <context.h>

/****************************************************************************
 * File:   main.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Main compiler program.
 * Interpret arguments and flags.
 */

int main(int argc, char *argv[])
{
	char *prog = argv[0];

	while (argc > 1) {
		if (!strcmp(argv[1],"-o")) {
			if (argc > 2) {
				if ((freopen(argv[2],"w",stdout)) == NULL) {
					fprintf(stderr,
						"%s: cannot create '%s'\n",
						prog,argv[1]);
					exit(1);
				} else {
					argc--;
					argv++;
				}
			} else {
				fprintf(stderr,"%s: -o file name missing\n",
						prog);
				exit(1);
			}
		} else if ((argc > 2) && (!strcmp(argv[1],"-rsrc"))) {
			argc--;
			argv++;
			rsrc_file = argv[1];
		} else if (!strcmp(argv[1],"-ret")) {
			rmreturn = 0;
		} else if (!strcmp(argv[1],"-g")) {
			dbcode = 1;
		} else if (!strcmp(argv[1],"-cps")) {
			cpsmode = 1;
#ifdef DEBUG
		} else if (!strcmp(argv[1],"-debug")) {
			debug = verbose = 1;
		} else if (!strcmp(argv[1],"-v")) {
			verbose = 1;
#endif
		} else if (*argv[1] != '-') {
			inputfile = str2name(argv[1]);
			if ((freopen(argv[1],"r",stdin)) == NULL) {
				fprintf(stderr,"%s: cannot open '%s'\n",
						prog,argv[1]);
				exit(1);
			}
		} else {
			fprintf(stderr,"%s: invalid argument '%s\n'",
					prog,argv[1]);
			exit(1);
		}
		argc--;
		argv++;
	}

	begin_program();
	parse_program();
	end_program();
	if (verbose)
		qlstatistics();
	exit(nrerrors ? 1 : 0);
	return 0;
}
