/****************************************************************************
 *
 * HISTORY
 * {2}	23-May-92  Rafael Bracho (rxb) at home.
 * 	Modified for TNT 3.0
 * 
 * {1}	May 1991  Cathy Waite & Tim Niblett, Turing Institute
 *	Created for tnt2.0.
 */ 

#ifndef _ClassVScrollbar_
#define _ClassVScrollbar_

#include <ambiguous.h>
#include "ClassCanvas.h"
#include "ClassControl.h"

typedef struct ScrollParameters ScrollParameters;

struct ScrollParameters {
	int	value;
	int	viewsize;
	int	maxobjects;
};

extern class ClassVScrollbar : ClassCanvas, ClassControl {

	/* Scrollbar auto repeat */

	TimeVal		ScrollThresh;
	TimeVal		ScrollDelay;
	void		motion(name);
	void		warpcursor();

	/* Values and Parameters */

	void		 setparameters(ScrollParameters);
	ScrollParameters parameters();
	int	         value();
	void		 setvalue(int);
	int		 EventToValue(eventtype *);

	/* Scrollbar Motion */

	ambiguous	HandleMotion(eventtype *);
};

#endif

