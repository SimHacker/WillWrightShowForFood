#include <cps.h>
#include <news.h>
#include "lunartags.h"

/****************************************************************************
 * File:   lunar.CPS
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Lunar lander example from the NeWS manual.
 */

#define M_PI		(3.1415)
#define torad(d)	((d) * M_PI / 180.0)
#define todeg(r)	((int)((r) * 180.0 / M_PI))

canvastype *backdrop;

int speed;
float angle;
int *shard = (int *)array(16);

#if (_OWNversion_ >= 300)
extern "PostScript" {/NeWS 3 0 findpackage beginpackage};
canvastype *fboverlay = createoverlay(framebuffer);
#endif

void makeshards(float shipdx, float shipdy)
{
	int i;

	speed = max(20,sqrt((shipdx * shipdx) + (shipdy * shipdy)));
	angle = atan(shipdy,shipdx) + M_PI;

	for (i = 0 ; i < 16 ; i++)
		shard[i] = rand();
}

void ps_boom(int x, int y, int sc, int in)
{
	int i, len;
	float theta, radius;

	gsave();
	translate(x,y);
	scale(sc,sc);

	for (i = 0 ; i < 16 ; i++) {
		theta = torad(shard[i] % 180 - 90) + angle;
		radius = shard[i] % speed  + (speed / 2);
		len = shard[i] % (speed / 2) + (speed / 4);

		gsave();
		translate(radius * cos(theta),radius * sin(theta));
		rotate(todeg(theta) + 90 + ((shard[i] % speed) - speed/2) * in);
		moveto(len,0);
		lineto(-len,0);
		stroke();
		grestore();
	}
	grestore();
}

void ps_lander(int thrust, int rotation, int x, int y)
{
	gsave();
	translate(x,y + 37.5);
	rotate(rotation);
	setgray(0);

	/* body */
	moveto(-18.5,-22.5);
	lineto(-18.5,-15.0); lineto(-5.5,-15.0); lineto(-15.0,-5.5);
	lineto(-15.0,5.5); lineto(-5.5,15.0); lineto(5.5,15.0);
	lineto(15.0,5.5); lineto(15.0,-5.5); lineto(5.5,-15.0);
	lineto(18.5,-15.0); lineto(18.5,-22.5); closepath();

	/* flame */
	moveto(-5.5,-22.5);
	lineto(0.0,-thrust - 22.5);
	lineto(5.5,-22.5);

	/* left leg */
	moveto(-15.0,-22.5); rlineto(-15.0,-15.0);
	rmoveto(-2.5,0.0); rlineto(5.0,0.0);
	moveto(-7.5,-22.5); lineto(-22.5,-30.0);

	/* right leg */
	moveto(15.0,-22.5); rlineto(15.0,-15.0);
	rmoveto(-2.5,0.0); rlineto(5.0,0.0);
	moveto(7.5,-22.5);lineto(22.5,-30.0);

	/* window */
	moveto(-5.0,4.0);rlineto(-4.0,4.0);rlineto(5.0,0.0); closepath();
	moveto(5.0,4.0);rlineto(4.0,4.0);rlineto(-5.0,0.0); closepath();
	stroke();

	grestore();
}

void ps_astronaut(int x, int y)
{
	gsave();
	translate(x,y);
	moveto(-5.0,0.0); lineto(0.0,10.0); lineto(5.0,0.0);
	moveto(0.0,10.0); lineto(0.0,22.5); rlineto(-2.5,2.5);
	rlineto(2.5,2.5); rlineto(2.5,-2.5); rlineto(-2.5,-2.5);
	moveto(-7.5,15.0); lineto(0.0,20.0); lineto(7.5,10.0);
	stroke();
	grestore();
}

void ps_starttimer(int delay)
{
	eventtype *evt = createevent();
	evt->Name = /Timer;
	evt->Canvas = backdrop;
#if (_OWNversion_ < 300)
	evt->TimeStampMS = currenttimems() + delay;
#else
	evt->TimeStamp = currenttime();
	evt->TimeStamp[1] += delay*1000;
#endif
	sendevent(evt);
}

void lunar_process()
{
	BBox b;
	eventtype *evt;

	currentprocess()->ProcessName = "lunar lander event manager";

	evt = createevent();
	evt->Name = [/Damaged, /Timer, /MouseDragged];
	evt->Canvas = backdrop;
	expressinterest(evt);

	while (1) {
		evt = awaitevent();
		switch (evt->Name) {
		case /Damaged:
			damagepath();
			clipcanvas();
			clippath();
			b = pathbbox();
			tagprint(DAMAGETAG,[b.x1,b.y1,b.x2,b.y2]);
			break;
		case /Timer:
			tagprint(TIMERTAG);
			break;
		case /MouseDragged:
			tagprint(MOUSETAG,[evt->XLocation,evt->YLocation]);
			break;
		}
	}
}

void ps_setup_screen()
{
	BBox b;

	/* Create a backdrop that is the size and 
	   shape of the framebuffer */
	backdrop = newcanvas(framebuffer);
	backdrop->Retained = false;
	backdrop->Transparent = false;

	setcanvas(framebuffer);
	clippath();
	reshapecanvas(backdrop);
	backdrop->Mapped = true;

	/* Start up a process to listen for some events and 
	   inform the C-side */
	fork(/lunar_process);

	clippath();
	b = pathbbox();
	setcursorlocation((b.x1 + b.x2)/2,(b.y1 + b.y2)/2);
	tagprint(SIZETAG,[b.x1,b.y1,b.x2,b.y2,usertime()]);
}

void ps_repaint()
{
	setcanvas(backdrop);
	clippath();
	fill(0);
	setgray(1);
}

void ps_eraseoverlay()
{
	setcanvas(fboverlay);
	erasepage();
}

void ps_initclip()
{
	newpath();
	clipcanvas();
}
