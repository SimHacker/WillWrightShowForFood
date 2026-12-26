#include <cps.h>
#include "examtags.h"

/****************************************************************************
 * File:   exam.CPS
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Output the screen size to the C client.
 */

#if (_OWNversion_ >= 300)
extern "PostScript" {/NeWS 3 0 findpackage beginpackage};
#endif

void ps_screen_size()
{
	Rect r;

	setcanvas(framebuffer);
	clippath();
	r = points2rect(pathbbox());
	tagprint(SCREENSIZE,[r.w, r.h]);
}

/*******************************************
 * Wakeup the C client with a WAKEUP message
 * after a number of milliseconds.
 */

void ps_wakeup(int ms)
{
#if (_OWNversion_ < 300)
	sleep(ms / (60 * 1000));
#else
	sleep((int *)[0,ms*1000]);
#endif
	tagprint(WAKEUP);
}

/*******************************************
 * Beep a few times.
 */

void ps_beep(int n)
{
	while (n-- > 0) {
		beep();
		pause();
	}
}
