#include "exam.h"
#include "examtags.h"

/****************************************************************************
 * File:   exam.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Test CPS connection.
 */

void main()
{
	int tag, width, height;

	/* Connect with PostScript and download program */
	if (!CPS_initialize_exam()) {
		fprintf(stderr,"Connection failed!\n");
		exit(1);
	}

	/* ask PostScript to send screen size */
	ps_screen_size();

	while (CPS_tag(&tag)) {
		switch (tag) {
		case 0: /* get rid of whatever is there */
			CPS_skip(); 
			break;
		case SCREENSIZE: 
			/* The screen width/height are send by PS */
			CPS_int2(&width,&height);
			printf("The screen is %d by %d pixels\n",width,height);
			ps_beep(4);

			/* Tell PS to wake us up in 2 sec */
			printf("Dozing off for about 2 seconds...\n");
			ps_wakeup(2000);
			break;
		case WAKEUP:
			/* Waking up */
			printf("I am awake again, goodbye!\n");
			exit(0);
		default:
			fprintf(stderr,"unknown tag %d\n",tag);
			break;
		}
	}

	exit(0);
}
