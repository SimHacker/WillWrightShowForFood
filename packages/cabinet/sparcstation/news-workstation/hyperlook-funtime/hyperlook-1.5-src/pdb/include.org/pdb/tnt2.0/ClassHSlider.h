/****************************************************************************
 * File:   tnt2.0/ClassHSlider.h
 * Author: Cathy Waite & Tim Niblet, Turing Institute
 * Date:   May 1991
 */ 

#ifndef _ClassHSlider_
#define _ClassHSlider_

#include <news.h>
#include "ClassCanvas.h"
#include "ClassControl.h"

extern class ClassHSlider : ClassCanvas , ClassControl{

	/* Slider Auto Repeat */

	float	SliderThresh();
	float	SliderDelay();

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
