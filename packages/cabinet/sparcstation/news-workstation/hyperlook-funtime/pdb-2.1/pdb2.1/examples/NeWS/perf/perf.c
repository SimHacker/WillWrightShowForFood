#include <stdio.h>
#include <rpcsvc/rstat.h>
#include "perf.h"
#include "perf_tags.h"

/****************************************************************************
 * File:   perf.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Performance monitor.
 */


#define MAXLOAD 1000

struct statstime old;

int new_stat(host)
char *host;
{
	struct statstime new;
	int i, total;

	if (rstat(host,&new) != 0) {
                fprintf(stderr,"failed to rstat %s\n",host);
		exit(1);
	}

	for (total = 1, i = 0 ; i < CPUSTATES ; i++) {
		int t = new.cp_time[i];
		total += new.cp_time[i] -= old.cp_time[i];
		old.cp_time[i] = (old.cp_time[i] * 0.75)  + (t * 0.25);
	}

	ps_stat((float)new.cp_time[CP_SYS] / total,
		(float)new.cp_time[CP_USER] / total);
}

void main()
{
	char host[128];
	int tag, width, height;

	gethostname(host,128);
	if (rstat(host,&old) != 0) {
                fprintf(stderr,"failed to rstat %s\n",host);
		exit(1);
	}

	/* Connect with PostScript and download program */
	if (!CPS_initialize_perf()) {
		fprintf(stderr,"Connection failed!\n");
		exit(1);
	}

	/* ask PostScript to send screen size */
	ps_timer(200);

	printf("cpu/user time indicationwill appear near the\n");
	printf("bottom left corner of the framebuffer\n");
	while (CPS_tag(&tag)) {
		switch (tag) {
		case 0: /* get rid of whatever is there */
			CPS_skip(); 
			break;
		case TIMER:
			new_stat(host);
			ps_timer(1000);
			break;
		default:
			fprintf(stderr,"unknown tag %d\n",tag);
			break;
		}
	}

	exit(0);
}
