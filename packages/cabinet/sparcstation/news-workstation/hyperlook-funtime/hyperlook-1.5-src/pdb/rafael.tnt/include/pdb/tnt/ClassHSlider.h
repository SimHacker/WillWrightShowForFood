/****************************************************************************
 *
 * HISTORY
 * {2}	23-May-92  Rafael Bracho (rxb) at home.
 * 	Modified for TNT 3.0 and beyond.
 * 
 * {1}	May 1991  Cathy Waite & Tim Niblett, Turing Institute
 *	Created for tnt2.0.
 */ 

#ifndef _ClassHSlider_
#define _ClassHSlider_

#include "ClassCanvas.h"
#include "ClassControl.h"

extern class ClassHSlider : ClassCanvas, ClassControl {

	/* Slider Auto Repeat */

	TimeVal	SliderThresh();
	TimeVal	SliderDelay();

	/* Values */

	void	setvalue(float);
	float	value();
	void	setrange(Range);
	Range	range();

	/* Granularity */

	void	setnormalizer(any);
	any	normalizer();
	void	setdelta(float);
	float	delta();

	/* Visual Presentation */

	void	 settickmarks(float);
	float	 tickmarks();
	void	 setendboxes(boolean);
	boolean `endboxes?`();

	/* Slider Label Positioning */

	Point	offset(name);
};

#endif
