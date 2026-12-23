/****************************************************************************
 * File:   tnt2.0/ClassVScrollbar.h
 * Author: Cathy Waite & Tim Niblet, Turing Institute
 * Date:   May 1991
 */ 

#ifndef _ClassVScrollbar_
#define _ClassVScrollbar_

#include <news.h>
#include "ClassCanvas.h"
#include "ClassControl.h"

extern class ClassVScrollbar : ClassCanvas , ClassControl{

struct ScrollParameters {
	int	value;
	int	viewsize;
	int	maxobjects;
};
typedef struct ScrollParameters ScrollParameters;

	/* Scrollbar auto repeat */

	float		ScrollThresh;
	float		ScrollDelay;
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

