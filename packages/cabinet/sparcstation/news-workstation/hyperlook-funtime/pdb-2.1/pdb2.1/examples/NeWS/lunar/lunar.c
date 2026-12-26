#include <math.h>
#include "lunar.h"
#include "lunartags.h"

/****************************************************************************
 * File:   lunar.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Lunar lander example from the NeWS manual.
 * Main program.
 */

#define GRAVITY		0.1
#define STARS		5000

#define TERRAINSIZE	100
int	terrain[TERRAINSIZE];

/* slot for a particular x value and x pos for a particluar slot */
#define slot(x)	(((x) - xmin) * TERRAINSIZE / (xmax - xmin))
#define xpos(s)	((s) * (xmax - xmin) / (TERRAINSIZE - 1) + xmin)

/* convert degrees to radians and back */
#define torad(deg)	((deg) * M_PI / 180.0)
#define todeg(rad)	((int) ((rad) * 180.0 / M_PI))

int xmin, ymin, xmax, ymax, randseed;

main()
{

	int dxmin, dymin, dxmax, dymax;
	int tag, mx, my;
	int	done = 0;
	int	terrainslot;
	int	thrust = 0, angle = 0;
	float	shipx, shipy, shipdx, shipdy;
	float	ground, realslot;
	int crashed, finished = 0;

	if (!CPS_initialize_lunar()) {
		fprintf(stderr,"Could not connect to server.\n");
		exit(1);
	}

	ps_setup_screen();

	while ((!done) && CPS_tag(&tag)) {
		switch (tag) {
		case 0: CPS_skip(); break;
		case SIZETAG:
			CPS_int4(&xmin, &ymin, &xmax, &ymax);
			CPS_int(&randseed);
			srand(randseed);
			shipx = (xmin * 9 + xmax) / 10.0;
			shipy = (ymin + ymax * 9) / 10.0;
			shipdx = 0.1;
			shipdy = -0.1;
			create_landscape();
			ps_starttimer(60);
			break;
		case DAMAGETAG:
			CPS_int4(&xmin, &ymin, &xmax, &ymax);
			repaint_landscape(xmin,ymin,xmax,ymax);
			break;
		case TIMERTAG:
			if (!finished) {
				shipx += shipdx;
				if (shipx <= xmin) {
					shipx = xmin;
					shipdx = -shipdx;
				} else if (shipx >= xmax) {
					shipx = xmax;
					shipdx = -shipdx;
				}
				shipy += shipdy;
				shipdy += cos(torad(angle)) * thrust / 
					30 - GRAVITY;
				shipdx -= sin(torad(angle)) * thrust / 30;
				terrainslot = (int) (realslot = slot(shipx));
				if (terrainslot > TERRAINSIZE - 2)
					terrainslot = TERRAINSIZE - 2;
				ground = terrain[terrainslot]
					+ (terrain[terrainslot + 1] 
					- terrain[terrainslot])
					* (realslot - terrainslot);
				ps_eraseoverlay();
				ps_lander(thrust, angle, 
					(int) shipx, (int) shipy);
				if (shipy <= ground) {
					shipy = ground;
					finished = 30;
					crashed = (abs(angle) >= 20 ||
						fabs(shipdx) >= 3.0 ||
						fabs(shipdy) >= 3.0);
					if (crashed)
					makeshards(shipdx, shipdy);
				}
			} else {
				ps_eraseoverlay();
				if (crashed)
					ps_boom((int) shipx, (int) shipy,
						(30 - finished) / 3 + 1,
						finished);
				else {
					ps_lander(0, 0, (int) shipx,
						(int) shipy);
					ps_astronaut(((int)shipx) - 50 +
						finished, (int)shipy);
				}
				if (--finished == 0)
					done = 1;
			}
			ps_starttimer(60);
			ps_flush_PostScript();
			break;
		case MOUSETAG:
			CPS_int2(&mx, &my);
			thrust = (my - ymin) * 50 / (ymax - ymin) - 25;
			angle = (mx - xmin) * 200 / (xmax - xmin) - 100;
			break;
		}
	}
	ps_eraseoverlay();
	ps_close_PostScript();
	exit(0);
}

create_landscape()
{
	int	i, ty = (rand() >> 4) % 128;
	int slope = (rand() >> 4) % 64;
	int maxty = (ymax + ymin) / 2;

	for (i = 0; i < TERRAINSIZE; i++) {
		terrain[i] = ty;
		ty += (((rand() >> 4) % 64) - slope);
		if (ty <= 1) {
			ty = 1;
			slope = (rand() >> 4) % 16;
		} else if (ty >= maxty) {
			ty = maxty;
			slope = (rand() >> 4) % 16 + 48;
		} else if ((rand() >> 4) % 16 < 5) {
			slope = (int) sqrt((float) ((rand() >> 4) % 1024));
			slope = ((rand() & (1 << 5)) ? slope + 32 : 32 - slope);
		}
	}
}


repaint_landscape(dmg_xmin, dmg_ymin, dmg_xmax, dmg_ymax)
int		dmg_xmin, dmg_ymin, dmg_xmax, dmg_ymax;
{
	int		i, slot_start, slot_end;
	int		x, y, numstars;

	ps_repaint();
	ps_moveto(0, terrain[0]);
	slot_start = slot(dmg_xmin) - 1;
	if (slot_start < 0)
	slot_start = 0;
	slot_end = slot(dmg_xmax) + 1;
	if (slot_end > TERRAINSIZE)
		slot_end = TERRAINSIZE;
	for (i = slot_start; i < slot_end; i++) {
		ps_lineto(xpos(i), terrain[i]);
	}
	ps_stroke();
	numstars = 0;
	dmg_xmax -= dmg_xmin;
	dmg_ymax -= dmg_ymin;
	for (i = dmg_xmax * dmg_ymax; (i -= STARS) > 0;) {
		x = (rand() >> 4) % dmg_xmax + dmg_xmin;
		y = (rand() >> 4) % dmg_ymax + dmg_ymin;
		if (y >= terrain[slot(x)]) {
			numstars++;
			ps_moveto(x, y);
			ps_lineto(x, y);
		}
	}
	if (numstars)
		ps_stroke();
	ps_initclip();
}

