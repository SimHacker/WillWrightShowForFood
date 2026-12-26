#include <cps.h>
#include "perf_tags.h"

/****************************************************************************
 * File:   perf.CPS
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Performance monitor.
 */

#if (_OWNversion_ >= 300)
extern "PostScript" {/NeWS 3 0 findpackage beginpackage};
#endif

void ps_timer(int ms)
{
#if (_OWNversion_ < 300)
	sleep(ms / (60 * 1000));
#else
	sleep((int *)[0,ms * 1000]);
#endif
	tagprint(TIMER);
}

void ps_stat(float systm, float usertm)
{
	rectpath(10,10,190,45);
	fill(0);

	setfont(/Helvetica-Bold,32);
	setgray(min(1,usertm*3));
	moveto(20,20);
	show("USER");

	setgray(min(1,systm*3));
	rmoveto(10,0);
	show("CPU");
}
