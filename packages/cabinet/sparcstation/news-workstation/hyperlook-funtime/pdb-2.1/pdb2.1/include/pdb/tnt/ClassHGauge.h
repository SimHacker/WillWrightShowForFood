/****************************************************************************
 *
 * HISTORY
 * {1}	May 1991  Cathy Waite & Tim Niblett, Turing Institute
 *	Created for tnt2.0.
 */ 

#ifndef _ClassHGauge_
#define _ClassHGauge_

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

};

#endif
