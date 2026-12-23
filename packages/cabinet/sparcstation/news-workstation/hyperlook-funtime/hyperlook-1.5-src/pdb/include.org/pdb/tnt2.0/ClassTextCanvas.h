/****************************************************************************
 * File:   tnt2.0/ClassTextCanvas.h
 * Author: Cathy Waite & Tim Niblet, Turing Institute
 * Date:   May 1991
 */ 

#ifndef _ClassTextCanvas_
#define _ClassTextCanvas_

#include <news.h>
#include "ClassCanvas.h"
#include "ClassSelection.h"

extern class ClassTextCanvas : ClassCanvas {

	void	DrawStart(eventtype *, ClassSelection *);
	void	DrawAdjust(eventtype *, ClassSelection *);
	void	DrawStop(eventtype *, ClassSelection *);
	char  * CurrentString(ClassSelection *);
};

#endif
