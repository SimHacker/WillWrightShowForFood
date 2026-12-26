/****************************************************************************
 *
 * HISTORY
 * {1}	May 1991  Cathy Waite & Tim Niblett, Turing Institute
 *	Created for tnt2.0.
 */ 

#ifndef _ClassLabel_
#define _ClassLabel_

#include "ClassRegion.h"

extern class ClassLabel : ClassRegion {

	/* Creation */

	void 		NewInit(DisplayItem);

	/* Label values */

	void		setvalue(DisplayItem);
	DisplayItem	value();
};

#endif
