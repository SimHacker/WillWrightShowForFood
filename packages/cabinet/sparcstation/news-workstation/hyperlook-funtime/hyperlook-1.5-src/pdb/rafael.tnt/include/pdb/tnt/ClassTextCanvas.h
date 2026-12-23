/****************************************************************************
 *
 * HISTORY
 * {2}	23-May-92  Rafael Bracho (rxb) at home.
 * 	Fixed names of methods to be Drag* instead of Draw* and
 *	CurrentText instead of CurrentString.  Also added the
 *	TNT 3.0 and beyond interface (where we LOST some
 *	methods ... this is not backwards compatible!).
 * 
 * {1}	May 1991  Cathy Waite & Tim Niblett, Turing Institute
 *	Created for tnt2.0.
 */ 

#ifndef _ClassTextCanvas_
#define _ClassTextCanvas_

#include "ClassCanvas.h"
#include "ClassSelection.h"

extern class ClassTextCanvas : ClassCanvas {

	void		DragStart(eventtype *, ClassSelection *);
	char		*CurrentText(ClassSelection *);
	void		SelectionCancel(ClassSelection *);
#if (_OWNversion < 300)
	void		DragAdjust(eventtype *, ClassSelection *);
	void		DragStop(eventtype *, ClassSelection *);
#endif
};

#endif
