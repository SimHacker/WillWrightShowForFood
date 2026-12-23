/****************************************************************************
 * File:   tnt2.0/ClassLabel.h
 * Author: Cathy Waite & Tim Niblet, Turing Institute
 * Date:   May 1991
 */ 

#ifndef _ClassLabel_
#define _ClassLabel_

#include <news.h>
#include "ClassRegion.h"

extern class ClassLabel : ClassRegion {

	/* Creation */

	void 		NewInit(any, any);	

	/* Label values */

	void		setvalue(DisplayItem);
	DisplayItem	value();
};

#endif
