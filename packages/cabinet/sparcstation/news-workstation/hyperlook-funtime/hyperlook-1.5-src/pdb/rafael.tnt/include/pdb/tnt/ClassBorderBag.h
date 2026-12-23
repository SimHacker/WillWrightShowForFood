/****************************************************************************
 *
 * HISTORY
 * {1}	May 1991  Cathy Waite & Tim Niblett, Turing Institute
 *	Created for tnt2.0.
 */ 

#ifndef _ClassBorderBag_
#define _ClassBorderBag_

#include "ClassBag.h"

struct Gaps {
	float	northgap;
	float	eastgap;
	float	southgap;
	float	westgap;
};

typedef	struct Gaps Gaps;

extern class ClassBorderBag : ClassBag {

	/* Positioning Clients */

	void	setgaps(Gaps);
	Gaps	gaps();

	void 	setinsets(Gaps);
	Gaps	insets();

};

#endif
