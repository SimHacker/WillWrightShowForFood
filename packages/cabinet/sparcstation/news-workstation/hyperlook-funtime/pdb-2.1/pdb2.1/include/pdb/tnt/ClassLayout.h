/****************************************************************************
 *
 * HISTORY
 * {1}	May 1991  Cathy Waite & Tim Niblett, Turing Institute
 *	Created for tnt2.0.
 */ 

#ifndef _ClassLayout_
#define _ClassLayout_

#include "ClassObject.h"

struct XYGaps{
	float horiz_gap;
	float vertical_gap;
};

typedef struct XYGaps XYGaps;

extern class ClassLayout : ClassObject {

	/* Geometry */

	Dim	minsize();
	Dim	preferredsize();

	/* Layout */

	void	Layout();
	void	setlayoutparameters(any *);
	any	*layoutparameters();

	void	setgaps(XYGaps);
	XYGaps	gaps();

	/* Useful functions for Calculated placement */

	any 	CURRENT();
	float	HEIGHT(any);
	any	PARENT();
	Point	POSITION(name, any);
	any	PREVIOUS();
	float	WIDTH(any);

	/* Subclass Responsibility Layout Procedures */

	Dim	CellSize();
	any	*List();
	void	Move(float, float, any);
	Dim	Size(any);
	Point	Location(any);
	Point	ResolveOffset(ClassObject *,name);
	any	ResolveReference(any);

};

#endif
