/****************************************************************************
 * File:   tnt2.0/ClassBorderBag.h
 * Author: Cathy Waite & Tim Niblet, Turing Institute
 * Date:   May 1991
 */ 

#ifndef _ClassBorderBag_
#define _ClassBorderBag_

#include <news.h>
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
