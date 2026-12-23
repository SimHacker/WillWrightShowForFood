/****************************************************************************
 * File:   tnt2.0/ClassHGauge.h
 * Author: Cathy Waite & Tim Niblet, Turing Institute
 * Date:   May 1991
 */ 

#ifndef _ClassHGauge_
#define _ClassHGauge_

#include <news.h>
#include "ClassRegion.h"

extern class ClassHGauge : ClassRegion {

	/* Gauge Values */

	void	setvalue(float);
	float	value();

	void	setrange(Range);
	Range	range();

	/* Gauge Granularity */

	void	setnormalizer(any);
	any	normalizer();

	/* Visual presentation of Gauges */

	void	settickmarks(float);
	float	tickmarks();

	/* Geometry */

	Point	offset(name);
};

#endif
