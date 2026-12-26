#include <util.h>

/****************************************************************************
 * File:   util/rsrc.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Resource management.
 * Resources are string which are read from the file RSRCFILE.
 * Each string is indexed using a resource number which is essentially
 * the line number in the resource file.
 *
 * The resource file may contain the following special lines:
 *	empty lines 	-- ignored
 * 	#number		-- set resource number
 *	% ....		-- comment
 *	%%....		-- a resource starting with %
 */

/****************************************************************************
 * Resource data structure.
 */

typedef struct r_src r_src;
struct r_src {
	int 	nr;
	name	*value;
	r_src	*next;
};

#ifndef RSRCFILE
#define RSRCFILE 	"/usr/ti/arthur/PDB2/lib/pdb.rsrc"
#endif
#ifndef MAXLN
#define MAXLN	256
#endif

char *rsrc_file = RSRCFILE;
static int rsrc_loaded = 0;
static r_src *rsrc_list = 0;

/****************************************************************************
 * Load resource data
 */

static void load_rsrc(char *filename)
{
	FILE *fp;
	char buf[MAXLN];
	int n;
	int len;
	r_src *r;

	if (!(fp = fopen(filename,"r"))) {
		fprintf(stderr,"cannot open resource file %s\n",filename);
		exit(1);
	}

	n = 0;
	while (fgets(buf,MAXLN,fp)) {
		switch (buf[0]) {
		case '#':
			n = atoi(buf+1);
		case '\0':
		case '\n':
		case '\r':
			break;
		case '%':
			if (buf[1] != '%')
				break;
			copybytes(buf,buf+1,MAXLN-1);
		default:
			len = strlen(buf);
			buf[len-1] = '\0';
			r = NEW(r_src,1);
			r->nr = n++;
			r->value = str2nm(buf,len-1);
			r->next = rsrc_list;
			rsrc_list = r;
		}
	}
	rsrc_loaded = 1;
	fclose(fp);
}

/****************************************************************************
 * Find a resource
 */

name *rsrc(int nr)
{
	register r_src *r;

	if (!rsrc_loaded)
		load_rsrc(rsrc_file);

	for (r = rsrc_list ; r ; r = r->next)
		if (r->nr == nr)
			return r->value;
	fprintf(stderr,"cannot find resource #%d\n",nr);
	exit(1);
	return 0;
}
